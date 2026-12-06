import SwiftUI
import AVFoundation

@main
struct DamCuoiChuotApp: App {
    init() {
        // Respect the silent switch and mix with the user's own music, like most games.
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color(red: 0.886, green: 0.706, blue: 0.235))
                .statusBarHidden(true)
                .preferredColorScheme(.light)
        }
    }
}
