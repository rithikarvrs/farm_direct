# farm_direct
# 🌾 FarmDirect — Farm to Table Marketplace

> A single-page web app that connects farmers directly to consumers — no middlemen, fair prices, real-time order tracking.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase_Realtime_DB-FFCA28?style=flat&logo=firebase&logoColor=black)

---

## 📌 What is FarmDirect?

FarmDirect is a web-based agri-tech marketplace built as a **single HTML file** using Vanilla JavaScript and Firebase Realtime Database.

It has two types of users:
- **Farmers** — can list products, manage inventory, and fulfill orders
- **Customers** — can browse produce, add to cart, save delivery address, and place orders

The platform solves a real problem: Indian farmers often earn only a fraction of the retail price because of multiple middlemen layers. FarmDirect creates a direct channel between producer and buyer.

---

## ✨ Features

### 👨‍🌾 Farmer Side
- Sign up / Login (Firebase Realtime Database)
- Add products with name, price, quantity (kg), image URL, farm location, and contact number
- View and delete own product listings
- Receive orders in real-time with customer name, phone, items ordered
- Update order status step by step: `Order Placed → Packed → Shipped → Out for Delivery → Delivered`

### 🛒 Customer Side
- Sign up / Login
- Browse all products from all farmers in a responsive grid
- Search products by name
- Filter nearby products by city/village name
- Add to cart (with quantity management), remove items
- Save delivery address (Name, Phone, Street, City, Pincode)
- Multi-step checkout: Browse → Address → Payment → Orders
- Payment method selection: Cash on Delivery, UPI, or Card
- View live order history with animated progress tracker

### ⚡ Real-Time Features
- Firebase live sync indicator (green dot = connected, grey = offline)
- Orders pushed to farmer dashboard in real-time using `db.ref().on("value")`
- Order status updates reflect instantly on customer's order history

---

## 🧱 Tech Stack

```
Frontend     →  HTML5, CSS3, Vanilla JavaScript (ES6+)
Database     →  Firebase Realtime Database (NoSQL)
Auth         →  Custom username/password stored in Firebase (no Firebase Auth SDK)
Storage      →  localStorage (cart persistence, delivery address per user)
Fonts        →  Google Fonts — Playfair Display, DM Sans
Hosting      →  Can be deployed via Firebase Hosting or any static host
```

---

## 🗂️ Project Structure

```
farmdirect/
└── index.html    ← Entire app: HTML + CSS + JavaScript in one file
```

> This is a single-file application. All logic, styles, and UI live inside `index.html`.

---

## 🗃️ Firebase Database Structure

```
farmdirect-db/
├── farmers/
│   └── {username}/
│       └── username, password
│
├── customers/
│   └── {username}/
│       └── username, password
│
├── products/
│   └── {farmerUsername}/
│       └── {productId}/
│           └── name, price, qty, img, location, contact
│
└── orders/
    └── {orderId}/
        └── items[], farmerUsername, customerUsername,
            customerName, phone, location,
            payment, status, time
```

---

## 🔄 Order Flow

```
Customer adds items to cart
        ↓
Saves delivery address (localStorage)
        ↓
Selects payment method (COD / UPI / Card)
        ↓
Places order → pushed to Firebase orders/
        ↓
Farmer sees it live on dashboard
        ↓
Farmer updates status: Packed → Shipped → Out for Delivery → Delivered
        ↓
Customer sees live progress bar update
```

---

## 🚀 How to Run

### Option 1 — Open directly in browser
1. Download `index.html`
2. Open with any browser (Chrome recommended)
3. Note: Firebase is already configured — it will connect to the live database

### Option 2 — Use your own Firebase
1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project → Enable **Realtime Database** (start in test mode)
3. Replace the `firebaseConfig` block in `index.html` with your own config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

4. Open `index.html` in browser — done!

---

## 📱 UI Highlights

- **Mobile-first responsive design** — works on small screens, product grid collapses to 1 column on mobile
- **Sticky navbar** with live Firebase connection status indicator
- **Bottom navigation bar** for customers (Shop / Address / Payment / Orders)
- **Animated order progress tracker** — 5-stage progress bar with pulsing current step
- **Toast notifications** for user actions (item added, order placed, errors)
- **Success popup** with animation on key actions

---

## ⚠️ Known Limitations

- Passwords are stored as **plain text** in Firebase — not suitable for production. Would need Firebase Authentication for a real deployment.
- No stock deduction on order placement — qty field is informational only.
- Cart stored in `localStorage` — clears if browser data is wiped.
- Single HTML file — not modular; would need refactoring into components for scaling.

---

## 💡 What I Learned

- Structuring a **NoSQL Firebase Realtime Database** for a two-sided marketplace
- Using `db.ref().on("value")` for **live data listeners** that update UI without page refresh
- Managing **multi-step UI flows** (browse → address → payment → orders) in a single-page app without a framework
- Using `Promise.all()` to handle **multiple async Firebase writes** when an order spans multiple farmers
- Storing and retrieving **per-user data from localStorage** (cart, address)
- Building a **responsive mobile-first layout** with CSS Grid and fixed bottom navigation

---

## 🔭 Future Improvements

- [ ] Migrate to Firebase Authentication (secure password hashing)
- [ ] Deduct stock quantity when order is placed (inventory management)
- [ ] Add image upload support (Firebase Storage)
- [ ] SMS/OTP login for feature phone users
- [ ] Multilingual support (Tamil, Hindi, Kannada)
- [ ] PWA / offline mode for low-connectivity areas
- [ ] Separate farmer and customer portals into different pages

---

## 👩‍💻 Author

**Rithika**
2nd Year CSE — Sri Shakthi Institute of Engineering and Technology, Coimbatore

GitHub: [@rithikarvrs](https://github.com/rithikarvrs)

---

*This project is for educational purposes.*
