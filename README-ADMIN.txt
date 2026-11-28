KENZORA ADMIN SETUP (about 20 minutes, no card needed)

A) FIREBASE (login + car database, free Spark plan)
1. Go to console.firebase.google.com > Add project > name it "kenzora-auto" (turn Google Analytics off).
2. Build > Authentication > Get started > Sign-in method > Email/Password > Enable > Save.
3. Authentication > Users > Add user: create each admin (2-3) with email + strong password.
   Copy each admin's "User UID" from the Users table.
4. Build > Firestore Database > Create database > Production mode > pick a location > Enable.
5. Firestore > Rules tab > replace everything with this (put YOUR admin UIDs), then Publish:
   rules_version = '2';
   service cloud.firestore { match /databases/{db}/documents { match /cars/{id} {
     allow read: if true;
     allow write: if request.auth != null && request.auth.uid in ['UID1','UID2','UID3'];
   } } }
6. Project settings (gear) > General > Your apps > Web (</>) > register app > copy the firebaseConfig values.
   Paste them into js/firebase-config.js as FIREBASE_CONFIG.
7. Authentication > Settings > Authorized domains > add your website domain.

B) CLOUDINARY (free photo hosting)
1. Sign up at cloudinary.com. Copy your Cloud name from the dashboard.
2. Settings > Upload > Upload presets > Add preset > Signing mode: Unsigned > Save. Copy the preset name.
3. Paste both into CLOUDINARY in js/firebase-config.js.
(Why not Firebase Storage? It now requires the paid Blaze plan.)

C) USE IT
Open yoursite.com/admin.html, log in, click "+ Add car". Upload several After and Before photos at once.
"Mark sold" hides a car from the public site but keeps it in admin. Delete removes it permanently.
Until FIREBASE_CONFIG is filled in, the site shows the 50 sample cars.
