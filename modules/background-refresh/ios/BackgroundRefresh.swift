import BackgroundTasks
import ExpoModulesCore
internal import Expo
import OSLog
import React
import UIKit

/// Also listed in app.json. iOS stops the app at launch if the two differ.
private let identifier = "com.triple60.quests.refresh"
private let log = Logger(subsystem: "com.triple60.quests", category: "refresh")

/// iOS wakes the app now and then to fetch news, for up to 30 seconds. This passes each wake-up on to the app's
/// JavaScript, starting it first if the app wasn't running. Everything here happens on the main thread.
final class Refresher {
  static let shared = Refresher()

  private var task: BGTask?
  /// iOS is waiting, and JavaScript hasn't been told yet.
  private var requested = false
  private var listener: Promise?

  func register() {
    BGTaskScheduler.shared.register(forTaskWithIdentifier: identifier, using: .main) { task in
      self.begin(task)
    }
  }

  /// Asks for the next wake-up. iOS picks the moment, often much later than this.
  func schedule() {
    let request = BGAppRefreshTaskRequest(identifier: identifier)
    request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
    do {
      try BGTaskScheduler.shared.submit(request)
    } catch {
      note("not scheduled, \(error.localizedDescription)")
    }
  }

  func begin(_ task: BGTask?) {
    note("begin")
    schedule()
    self.task = task
    task?.expirationHandler = {
      DispatchQueue.main.async {
        self.complete(false)
      }
    }
    requested = true
    startJavaScript()
    deliver()
  }

  /// JavaScript is ready for the next wake-up.
  func next(_ promise: Promise) {
    note("JavaScript is listening")
    listener = promise
    deliver()
  }

  func finish(_ success: Bool) {
    // Still undelivered means this answer is for an earlier wake-up that ran out of time.
    if !requested {
      complete(success)
    }
  }

  /// Holds nothing about the quests themselves.
  private func note(_ event: String) {
    log.notice("Quests refresh: \(event, privacy: .public)")
  }

  private func deliver() {
    guard requested, let listener else {
      return
    }
    requested = false
    self.listener = nil
    note("told JavaScript")
    listener.resolve()
  }

  private func complete(_ success: Bool) {
    note(success ? "end, synced" : "end, not synced")
    requested = false
    task?.setTaskCompleted(success: success)
    task = nil
  }

  /// Normally the first window starts JavaScript, and a closed app that is woken has none.
  /// Does nothing if it is running already, and a window that opens later uses the same one.
  private func startJavaScript() {
    guard let factory = (UIApplication.shared.delegate as? ExpoReactNativeFactoryProvider)?.reactNativeFactory else {
      return note("no React Native factory")
    }
    ReactStarter.start(withViews: factory.rootViewFactory, bundle: factory.bundleConfiguration)
  }
}

public class BackgroundRefreshSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    Refresher.shared.register()
#if targetEnvironment(simulator)
    // The simulator never wakes apps, so the automatic check asks for one this way.
    switch ProcessInfo.processInfo.environment["QUESTS_REFRESH"] {
    case "now": Refresher.shared.begin(nil)
    case "soon": DispatchQueue.main.async { Refresher.shared.begin(nil) }
    case "window": DispatchQueue.main.asyncAfter(deadline: .now() + 5) { Refresher.shared.begin(nil) }
    default: break
    }
#endif
    return true
  }

  public func applicationDidEnterBackground(_ application: UIApplication) {
    Refresher.shared.schedule()
  }
}

public class BackgroundRefreshModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BackgroundRefresh")

    AsyncFunction("next") { (promise: Promise) in
      Refresher.shared.next(promise)
    }.runOnQueue(.main)

    AsyncFunction("finish") { (success: Bool) in
      Refresher.shared.finish(success)
    }.runOnQueue(.main)
  }
}
