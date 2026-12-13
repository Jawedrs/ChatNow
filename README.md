# ChatNow: Real-time Chat App

A real-time 1:1 and group chat app built with **React Native (Expo) + TypeScript**, **React Native Firebase** (Auth, Firestore, Storage, Cloud Messaging), **Expo Router** and the **Context API** with custom hooks. Builds ship with **EAS Build** and over-the-air updates with **EAS Update**.

Features: email and phone OTP sign-in, 1:1 and group chats, live messages, typing indicators, read receipts (✓ sent, ✓✓ read), online / last-seen presence, image sharing, push notifications for new messages, paginated message history, and offline sending (messages queue and sync when back online).

---

## Run it

React Native Firebase uses native code, so this app runs in a **development build**, not Expo Go.

### 1. Firebase project (once)

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Authentication** → enable **Email/Password** and **Phone**. Under Phone, add a test number (e.g. `+91 99999 99999`, code `123456`) to sign in without real SMS.
3. Create a **Firestore** database and a **Storage** bucket.
4. Add an **Android app** with package `dev.jawedrs.chatnow` → download `google-services.json` to the project root.
   Add an **iOS app** with bundle id `dev.jawedrs.chatnow` → download `GoogleService-Info.plist` to the project root.
   (These files are not secret. Access is controlled by the security rules.)
5. Deploy rules, indexes and the push function with the Firebase CLI:
   ```bash
   npm i -g firebase-tools && firebase login
   firebase use --add            # pick your project
   cd functions && npm install && cd ..
   firebase deploy --only firestore,storage,functions
   ```
   Cloud Functions need the Blaze (pay-as-you-go) plan; the free tier covers a demo.

### 2. Build and run

```bash
npm install
npx eas-cli login
npx eas-cli init                                   # links an EAS project, fills in the project id
npx eas-cli build --profile development --platform android
# install the build on your phone, then:
npx expo start
```

Have a local Android Studio or Xcode? `npx expo run:android` / `npx expo run:ios` also works.

### 3. Ship

```bash
npx eas-cli build --profile preview --platform android   # shareable APK for testers
npx eas-cli update --channel preview --message "Fix typo"  # push JS changes over the air, no new build
```

`app.json` uses `runtimeVersion: { policy: "appVersion" }`, so an update only reaches builds with the same app version (no JS/native mismatch). Replace `REPLACE_WITH_EAS_PROJECT_ID` in `updates.url` if `eas init` doesn't do it for you.

---

## Architecture

```mermaid
flowchart LR
  subgraph App["Expo app"]
    Screens["Screens (Expo Router)"] --> Hooks["Custom hooks<br/>useMessages · useTyping · usePresence · usePushNotifications"]
    Screens --> Ctx["Context<br/>AuthContext · ChatsContext"]
    Hooks --> Svc[chatService]
    Ctx --> FB[(React Native Firebase)]
    Svc --> FB
  end
  FB --> Auth[Firebase Auth]
  FB --> FS[(Firestore)]
  FB --> ST[(Storage)]
  FS -- "new message trigger" --> CF[Cloud Function onNewMessage]
  CF --> FCM[Cloud Messaging] --> Devices[Other members' phones]
```

### Firestore data model

```
users/{uid}
  displayName, nameLower, contact, online, lastSeen, fcmTokens[]

chats/{chatId}                 direct chat id = both uids sorted and joined with "_"
  type: 'direct' | 'group', name?, members[], memberNames{uid: name}
  lastMessage {text, senderId, createdAt}, updatedAt
  typing   {uid: boolean}       typing indicators
  lastRead {uid: timestamp}     read receipts

chats/{chatId}/messages/{id}
  senderId, text? | imageUrl?, createdAt
```

Why this shape: the chat list needs one query (`members array-contains me, orderBy updatedAt`), and typing, read receipts and the last-message preview all come from that same live listener. Messages are a sub-collection so a chat with 10,000 messages doesn't slow the chat list down.

### Folder structure

```
index.ts                       entry: FCM background handler, then Expo Router
src/
  app/                         routes (Expo Router: each file is a screen)
    _layout.tsx                providers + Stack.Protected auth guard
    sign-in.tsx, sign-up.tsx, phone.tsx
    index.tsx                  chat list
    new-chat.tsx               user search, 1:1 or group
    chat/[id].tsx              conversation
    profile.tsx                name, EAS Update check, sign out
  context/AuthContext.tsx      Firebase user + profile, useAuth()
  context/ChatsContext.tsx     live list of my chats, useChats() / useChat(id)
  hooks/                       useMessages (pagination), useTyping, usePresence, usePushNotifications
  services/chatService.ts      every Firestore / Storage write
  components/                  MessageBubble, Composer, Avatar, ui
functions/src/index.ts         Cloud Function: push on new message
firebase/                      Firestore + Storage security rules, indexes
```

---

## How the key parts work

### State: Context API + custom hooks
- **AuthContext** subscribes to `onAuthStateChanged` and the user's profile doc. Firebase keeps the session on the device, so users stay signed in.
- **ChatsContext** holds one live listener for all of my chats. The list, the chat header and unread dots all read from it, so there is never a duplicate listener.
- Screens use hooks (`useAuth`, `useChats`, `useMessages`), never the contexts directly. Context values are wrapped in `useMemo` so consumers re-render only when the data changes.
- Why not Redux? The data is already live and cached by Firestore; the app only needs to share it. Context + hooks is enough and keeps the code small.

### Auth guard with Expo Router
`Stack.Protected guard={!!user}` makes chat screens unreachable while signed out (and auth screens while signed in). Signing in or out needs no `navigate()` call: the guard flips and the router redirects.

### Phone OTP
`signInWithPhoneNumber(auth, phone)` sends the SMS and returns a `ConfirmationResult`; `confirm(code)` signs in. React Native Firebase verifies the app natively (Play Integrity / APNs), so there's no reCAPTCHA web view.

### Real-time messages with pagination (`hooks/useMessages.ts`)
1. Fetch the newest 25 messages once. The oldest of them is the **anchor**.
2. Listen live to everything from the anchor to now. New messages arrive through this listener and nothing slides out of view.
3. Scrolling up calls `loadOlder()`, a one-time `getDocs` with `startAfter(oldest)` and `limit(25)`.

Only the newest page is live, so opening a long conversation reads 25 documents, not thousands. The list is an **inverted FlatList**, so it starts at the bottom and "end reached" means "scrolled to the top".

### Typing indicators (`hooks/useTyping.ts`)
On the first keystroke set `typing.{me} = true`; after 2.5 s without typing (or on send) set it back to false. Writes happen once per typing burst, not per keystroke.

### Read receipts
Opening a chat writes `lastRead.{me} = serverTimestamp()`. My message shows ✓✓ when **every other member's** `lastRead` is at or after its `createdAt`. Pending writes (offline or slow network) show a clock, using Firestore's `hasPendingWrites` metadata.

### Presence
`AppState` changes set `online` and `lastSeen` on my profile. Limitation: if the app is killed, Firestore can't notice. The production fix is Realtime Database's `onDisconnect()` mirrored into Firestore by a Cloud Function, or a heartbeat.

### Image sharing
`expo-image-picker` → `putFile` to `chats/{chatId}/…` in Storage → `getDownloadURL` → message with `imageUrl`. Storage rules allow only images under 5 MB from signed-in users. `expo-image` caches downloaded images.

### Push notifications
1. The app asks for permission (`expo-notifications` handles the Android 13+ prompt and the `messages` channel), gets the **FCM token** and adds it to `users/{uid}.fcmTokens`.
2. The `onNewMessage` **Cloud Function** runs on every new message and calls `sendEachForMulticast` to all other members' tokens, removing tokens FCM rejects.
3. Tapping a notification opens that chat (`onNotificationOpenedApp` / `getInitialNotification`).

Sending happens on the server so no FCM credentials ever ship inside the app.

### Atomic writes
Sending a message uses a `writeBatch`: the message, the chat's `lastMessage`, `updatedAt`, my read receipt and `typing = false` are written together, so the list and the conversation never disagree.

### Security rules (`firebase/firestore.rules`)
Only members can read a chat or its messages; you can only send as yourself; members can't change membership after creation; messages can't be edited or deleted.

---

## Interview cheat sheet

**How do you keep long chats fast?** Pagination: one live page plus older pages fetched on demand, an inverted FlatList, memoised bubbles, cached images.

**How do read receipts work?** A `lastRead` timestamp per member on the chat doc, compared with each message's `createdAt`. One write per chat open instead of one per message.

**What happens offline?** Firestore's local cache shows old messages, new ones are queued (clock icon) and sync automatically when the connection returns.

**Why a Cloud Function for push?** Sending needs server credentials; the trigger also guarantees a push for every message, even if the sender's app closes right after sending.

**What's the difference between EAS Build and EAS Update?** Build makes a new native binary (needed when native code or config changes). Update ships only a new JavaScript bundle to existing builds with the same runtime version, in minutes, without a store review.

**What would you improve?** RTDB-backed presence, unread counts via a Cloud Function, message reactions and replies, image thumbnails generated server-side, and tests with the Firebase emulator suite.
