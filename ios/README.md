# Jarvis for iPhone

A small iOS app that opens Jarvis full screen with mic access.

## Build it on your phone

1. On your Mac, install the tools (once):
   ```
   brew install xcodegen
   ```
2. Clone and make the Xcode project:
   ```
   git clone https://github.com/pranav-atreya10/w.git
   cd w/ios
   xcodegen
   open Jarvis.xcodeproj
   ```
3. In Xcode, click **Jarvis** in the left sidebar → **Signing & Capabilities** → pick your Apple ID under **Team**.
   If it says the bundle ID is taken, change `com.pranavatreya.jarvis` to anything unique.
4. Plug in your iPhone, pick it at the top of Xcode, and press **▶ Run**.
5. On your iPhone: **Settings → General → VPN & Device Management** → trust your Apple ID.
   (If asked, also turn on **Developer Mode** in Settings → Privacy & Security.)

With a free Apple ID the app stops opening after 7 days. Just press Run again in Xcode to refresh it.
