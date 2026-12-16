import UIKit
import Capacitor
import WebKit

/// Native iOS chrome around the web game: a real UITabBar, a navigation bar
/// for the play screen (back, pause and a "more" menu) and system alerts.
/// On iOS 26 these get Liquid Glass from UIKit itself; on older versions they
/// are the standard translucent bars. The web layer (native/ios.js) drives it
/// and keeps the game's own logic: this plugin only shows controls and reports
/// taps back as events.
@objc(NativeChromePlugin)
public class NativeChromePlugin: CAPPlugin, CAPBridgedPlugin, UITabBarDelegate, UIGestureRecognizerDelegate {
    public let identifier = "NativeChromePlugin"
    public let jsName = "NativeChrome"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setAppearance", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTabs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTabBar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTopBar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alert", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "actionSheet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSwipeBack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setButtons", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise),
    ]

    private var tabBar: UITabBar?
    private var tabIds: [String] = []
    private var navBar: UINavigationBar?
    private let navItem = UINavigationItem()
    private let titleLabel = UILabel()
    private let subtitleLabel = UILabel()
    private var pauseItem: UIBarButtonItem?
    private var moreItem: UIBarButtonItem?
    private var lastTabHeight: CGFloat = -1
    private var lastTopHeight: CGFloat = -1
    private var edgePan: UIScreenEdgePanGestureRecognizer?
    private var buttons: [String: UIButton] = [:]

    private var hostView: UIView? { bridge?.viewController?.view }

    // MARK: appearance

    /// { dark: Bool, tint: "#rrggbb" } — the app has its own light/dark
    /// setting, so the native bars and alerts follow it, not the system.
    @objc func setAppearance(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let dark = call.getBool("dark", true)
            let style: UIUserInterfaceStyle = dark ? .dark : .light
            self.bridge?.viewController?.view.window?.overrideUserInterfaceStyle = style
            self.bridge?.viewController?.overrideUserInterfaceStyle = style
            if let hex = call.getString("tint"), let color = UIColor(hex: hex) {
                self.tabBar?.tintColor = color
            }
            call.resolve()
        }
    }

    // MARK: tab bar

    /// { tabs: [{ id, title, symbol, selectedSymbol? }], selected, tint? }
    @objc func setTabs(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let bar = self.ensureTabBar() else { return call.reject("no view") }
            let tabs = call.getArray("tabs", JSObject.self) ?? []
            self.tabIds = tabs.map { ($0["id"] as? String) ?? "" }
            bar.items = tabs.enumerated().map { index, tab in
                let symbol = (tab["symbol"] as? String) ?? "circle"
                let selected = (tab["selectedSymbol"] as? String) ?? symbol
                let item = UITabBarItem(title: tab["title"] as? String,
                                        image: UIImage(systemName: symbol),
                                        selectedImage: UIImage(systemName: selected))
                item.tag = index
                return item
            }
            if let hex = call.getString("tint"), let color = UIColor(hex: hex) { bar.tintColor = color }
            self.select(call.getString("selected"))
            self.reportLayout()
            call.resolve()
        }
    }

    /// { visible?: Bool, selected?: String }
    @objc func setTabBar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let bar = self.ensureTabBar() else { return call.reject("no view") }
            if let id = call.getString("selected") { self.select(id) }
            if let visible = call.getBool("visible") { self.setVisible(bar, visible, animated: call.getBool("animated", true)) }
            self.reportLayout()
            call.resolve()
        }
    }

    private func select(_ id: String?) {
        guard let bar = tabBar, let id = id, let index = tabIds.firstIndex(of: id),
              let items = bar.items, index < items.count else { return }
        bar.selectedItem = items[index]
    }

    private func ensureTabBar() -> UITabBar? {
        if let bar = tabBar { return bar }
        guard let view = hostView else { return nil }
        let bar = UITabBar()
        bar.delegate = self
        bar.translatesAutoresizingMaskIntoConstraints = false
        bar.isHidden = true
        bar.alpha = 0
        view.addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bar.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        tabBar = bar
        return bar
    }

    public func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard item.tag < tabIds.count else { return }
        notifyListeners("tabSelected", data: ["id": tabIds[item.tag]])
    }

    // MARK: top bar (play screen)

    /// { visible?, title?, subtitle?, paused?, labels: { back, pause, resume, more },
    ///   menu?: { title?, items: [MenuItem] } }
    /// MenuItem = { id, title, subtitle?, symbol?, disabled?, destructive?,
    ///              checked?, inline?, items?: [MenuItem] }
    @objc func setTopBar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let bar = self.ensureNavBar() else { return call.reject("no view") }
            if let title = call.getString("title") { self.titleLabel.text = title }
            if let subtitle = call.getString("subtitle") { self.subtitleLabel.text = subtitle }
            self.navItem.titleView?.accessibilityLabel = [self.titleLabel.text, self.subtitleLabel.text]
                .compactMap { $0 }.joined(separator: ", ")
            let labels = call.getObject("labels") ?? [:]
            if let back = labels["back"] as? String { self.navItem.leftBarButtonItem?.accessibilityLabel = back }
            if let more = labels["more"] as? String { self.moreItem?.accessibilityLabel = more }
            if let paused = call.getBool("paused") {
                self.pauseItem?.image = UIImage(systemName: paused ? "play.fill" : "pause.fill")
                self.pauseItem?.accessibilityLabel = labels[paused ? "resume" : "pause"] as? String
            }
            if let menu = call.getObject("menu") {
                let items = (menu["items"] as? [JSObject]) ?? []
                self.moreItem?.menu = UIMenu(title: (menu["title"] as? String) ?? "",
                                             children: items.map { self.menuElement($0) })
            }
            if let visible = call.getBool("visible") { self.setVisible(bar, visible, animated: call.getBool("animated", true)) }
            self.reportLayout()
            call.resolve()
        }
    }

    private func ensureNavBar() -> UINavigationBar? {
        if let bar = navBar { return bar }
        guard let view = hostView else { return nil }
        let bar = UINavigationBar()
        bar.translatesAutoresizingMaskIntoConstraints = false
        // no bar background: the buttons float over the game (glass on iOS 26)
        let appearance = UINavigationBarAppearance()
        appearance.configureWithTransparentBackground()
        bar.standardAppearance = appearance
        bar.scrollEdgeAppearance = appearance
        bar.compactAppearance = appearance
        bar.tintColor = .label

        titleLabel.font = UIFont.preferredFont(forTextStyle: .headline)
        titleLabel.adjustsFontForContentSizeCategory = true
        titleLabel.textColor = .label
        subtitleLabel.font = UIFont.preferredFont(forTextStyle: .caption1)
        subtitleLabel.adjustsFontForContentSizeCategory = true
        subtitleLabel.textColor = .secondaryLabel
        let stack = UIStackView(arrangedSubviews: [titleLabel, subtitleLabel])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 0
        stack.isAccessibilityElement = true
        stack.accessibilityTraits = .header
        navItem.titleView = stack

        navItem.leftBarButtonItem = UIBarButtonItem(
            image: UIImage(systemName: "chevron.backward"),
            primaryAction: UIAction { [weak self] _ in self?.notifyListeners("topBarAction", data: ["id": "back"]) })
        let pause = UIBarButtonItem(
            image: UIImage(systemName: "pause.fill"),
            primaryAction: UIAction { [weak self] _ in self?.notifyListeners("topBarAction", data: ["id": "pause"]) })
        let more = UIBarButtonItem(image: UIImage(systemName: "ellipsis"), menu: UIMenu(children: []))
        pauseItem = pause
        moreItem = more
        navItem.rightBarButtonItems = [more, pause] // first is the outermost
        bar.setItems([navItem], animated: false)

        bar.isHidden = true
        bar.alpha = 0
        view.addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
        ])
        navBar = bar
        return bar
    }

    private func menuElement(_ item: JSObject) -> UIMenuElement {
        let title = (item["title"] as? String) ?? ""
        let image = (item["symbol"] as? String).flatMap { UIImage(systemName: $0) }
        if let children = item["items"] as? [JSObject] {
            let options: UIMenu.Options = (item["inline"] as? Bool) == true ? .displayInline : []
            return UIMenu(title: title, image: image, options: options, children: children.map { menuElement($0) })
        }
        let id = (item["id"] as? String) ?? ""
        var attributes: UIMenuElement.Attributes = []
        if (item["disabled"] as? Bool) == true { attributes.insert(.disabled) }
        if (item["destructive"] as? Bool) == true { attributes.insert(.destructive) }
        let action = UIAction(title: title, image: image, attributes: attributes,
                              state: (item["checked"] as? Bool) == true ? .on : .off) { [weak self] _ in
            self?.notifyListeners("topBarAction", data: ["id": id])
        }
        if let subtitle = item["subtitle"] as? String { action.subtitle = subtitle }
        return action
    }

    // MARK: alerts

    /// { title?, message?, actions: [{ title, style: default|cancel|destructive, preferred?, disabled? }] }
    /// resolves { index } of the tapped action
    @objc func alert(_ call: CAPPluginCall) {
        present(call, style: .alert)
    }

    /// Same as alert, as an action sheet coming from rect: { x, y, width, height }
    /// (web view coordinates; on iOS 26 it opens from there as a popover)
    @objc func actionSheet(_ call: CAPPluginCall) {
        present(call, style: .actionSheet)
    }

    private func present(_ call: CAPPluginCall, style preferredStyle: UIAlertController.Style) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController, let view = vc.view else { return call.reject("no view") }
            let alert = UIAlertController(title: call.getString("title"), message: call.getString("message"),
                                          preferredStyle: preferredStyle)
            let actions = call.getArray("actions", JSObject.self) ?? []
            for (index, spec) in actions.enumerated() {
                let style: UIAlertAction.Style
                switch spec["style"] as? String {
                case "cancel": style = .cancel
                case "destructive": style = .destructive
                default: style = .default
                }
                let action = UIAlertAction(title: spec["title"] as? String, style: style) { _ in
                    call.resolve(["index": index])
                }
                action.isEnabled = (spec["disabled"] as? Bool) != true
                alert.addAction(action)
                if (spec["preferred"] as? Bool) == true { alert.preferredAction = action }
            }
            if let popover = alert.popoverPresentationController {
                popover.sourceView = view
                if let r = call.getObject("rect"),
                   let x = r["x"] as? Double, let y = r["y"] as? Double,
                   let w = r["width"] as? Double, let h = r["height"] as? Double {
                    popover.sourceRect = CGRect(x: x, y: y, width: w, height: h)
                } else {
                    popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY, width: 0, height: 0)
                }
            }
            (vc.presentedViewController ?? vc).present(alert, animated: true)
        }
    }

    // MARK: floating glass buttons

    /// { buttons: [{ id, symbol, label, x, y, size }] } — round buttons over
    /// the page (home "how to play", back on Me sub-pages and Statistics,
    /// close and share on the Win screen). The web layer gives each one's
    /// place in the page's own coordinates (CSS pixels = points); buttons not
    /// in the list fade out. A tap sends buttonTap { id }.
    @objc func setButtons(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let view = self.hostView else { return call.reject("no view") }
            let list = call.getArray("buttons", JSObject.self) ?? []
            var keep = Set<String>()
            for item in list {
                guard let id = item["id"] as? String else { continue }
                keep.insert(id)
                let size = CGFloat((item["size"] as? Double) ?? 44)
                let frame = CGRect(x: CGFloat((item["x"] as? Double) ?? 0),
                                   y: CGFloat((item["y"] as? Double) ?? 0),
                                   width: size, height: size)
                let button = self.buttons[id] ?? self.makeButton(id, in: view)
                let symbol = (item["symbol"] as? String) ?? "circle"
                button.configuration?.image = UIImage(systemName: symbol,
                    withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .semibold))
                button.accessibilityLabel = item["label"] as? String
                button.frame = frame
                self.setVisible(button, true, animated: true)
            }
            for (id, button) in self.buttons where !keep.contains(id) {
                self.setVisible(button, false, animated: true)
            }
            call.resolve()
        }
    }

    private func makeButton(_ id: String, in view: UIView) -> UIButton {
        var config: UIButton.Configuration
        if #available(iOS 26.0, *) {
            config = .glass()
        } else {
            config = .gray()
            config.background.visualEffect = UIBlurEffect(style: .systemThinMaterial)
        }
        config.cornerStyle = .capsule
        config.baseForegroundColor = .label
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
            self?.notifyListeners("buttonTap", data: ["id": id])
        })
        button.isHidden = true
        button.alpha = 0
        view.addSubview(button)
        buttons[id] = button
        return button
    }

    // MARK: haptics

    /// { style: "selection" | "light" } — only for tab changes and menu picks
    @objc func haptic(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if call.getString("style") == "light" {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            } else {
                UISelectionFeedbackGenerator().selectionChanged()
            }
            call.resolve()
        }
    }

    // MARK: swipe back

    /// { enabled: Bool } — the web layer turns the left-edge swipe on where
    /// there is somewhere to go back to (play, Me sub-pages, statistics).
    /// WKWebView's own back/forward swipe stays off: the app routes with
    /// hashes, so history swipes would jump between tabs.
    @objc func setSwipeBack(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let enabled = call.getBool("enabled", false)
            if enabled, self.edgePan == nil, let web = self.bridge?.webView {
                let pan = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(self.onEdgePan(_:)))
                pan.edges = .left
                pan.delegate = self
                web.addGestureRecognizer(pan)
                // the page must not scroll or tap while the edge swipe is deciding
                web.scrollView.panGestureRecognizer.require(toFail: pan)
                self.edgePan = pan
            }
            self.edgePan?.isEnabled = enabled
            call.resolve()
        }
    }

    public func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        false
    }

    /// Sends { state: began|changed|ended|cancelled, x, width, completed? }.
    /// The web page moves with the finger; the navigation bar moves with it
    /// here, so the whole screen slides like a UINavigationController pop.
    @objc private func onEdgePan(_ g: UIScreenEdgePanGestureRecognizer) {
        guard let view = g.view else { return }
        let width = max(view.bounds.width, 1)
        let x = max(0, g.translation(in: view).x)
        let bar = (navBar?.isHidden == false) ? navBar : nil
        switch g.state {
        case .began, .changed:
            bar?.transform = CGAffineTransform(translationX: x, y: 0)
            // the floating buttons belong to the page being popped: fade them
            for b in buttons.values where !b.isHidden { b.alpha = 1 - min(1, x / (width * 0.5)) }
            notifyListeners("swipeBack", data: ["state": g.state == .began ? "began" : "changed", "x": x, "width": width])
        case .ended, .cancelled, .failed:
            let v = g.velocity(in: view).x
            let completed = g.state == .ended && (x > width * 0.35 || (v > 600 && x > 20)) && v > -200
            notifyListeners("swipeBack", data: ["state": completed ? "ended" : "cancelled", "x": x, "width": width, "completed": completed])
            UIView.animate(withDuration: 0.25, delay: 0, options: [.curveEaseOut], animations: {
                bar?.transform = completed ? CGAffineTransform(translationX: width, y: 0) : .identity
                if !completed { for b in self.buttons.values where !b.isHidden { b.alpha = 1 } }
            }, completion: { _ in
                guard completed, let bar = bar else { return }
                bar.alpha = 0
                bar.isHidden = true
                bar.transform = .identity
            })
        default:
            break
        }
    }

    // MARK: helpers

    private func setVisible(_ view: UIView, _ visible: Bool, animated: Bool) {
        if visible == !view.isHidden && view.alpha == (visible ? 1 : 0) { return }
        if visible { view.isHidden = false }
        let change = { view.alpha = visible ? 1 : 0 }
        let done: (Bool) -> Void = { _ in if !visible && view.alpha == 0 { view.isHidden = true } }
        if animated && !UIAccessibility.isReduceMotionEnabled {
            UIView.animate(withDuration: 0.2, animations: change, completion: done)
        } else {
            change()
            done(true)
        }
    }

    /// Tells the web layer how tall the bars are (whether shown or not; the
    /// web layer knows which ones it shows), so it can pad its content.
    private func reportLayout() {
        hostView?.layoutIfNeeded()
        let tab = tabBar?.frame.height ?? 0
        let top = navBar?.frame.height ?? 0
        if tab == lastTabHeight && top == lastTopHeight { return }
        lastTabHeight = tab
        lastTopHeight = top
        notifyListeners("layout", data: ["tabBar": tab, "topBar": top])
    }
}

private extension UIColor {
    convenience init?(hex: String) {
        var s = hex.trimmingCharacters(in: .whitespaces)
        if s.hasPrefix("#") { s.removeFirst() }
        guard s.count == 6, let v = UInt32(s, radix: 16) else { return nil }
        self.init(red: CGFloat((v >> 16) & 0xff) / 255,
                  green: CGFloat((v >> 8) & 0xff) / 255,
                  blue: CGFloat(v & 0xff) / 255,
                  alpha: 1)
    }
}
