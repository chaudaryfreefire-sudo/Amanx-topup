# AmanX TopUp — Premium Redesign

## Included
- `index.html` — redesigned customer storefront
- `style.css` — premium responsive black-and-gold styling
- `script.js` — your existing Firebase, WhatsApp order, customer order history, and admin order logic
- `admin.html` — existing separate admin login/dashboard
- `amanx-logo.jpeg` — existing brand logo
- `esewa-qr.jpeg` — existing eSewa QR image
- `nabil-qr-only.png` — Nabil Bank QR code only (account details cropped out)

## Important before publishing
1. Keep all files in the same GitHub Pages repository folder.
2. Your HTML still references `khalti-qr.jpeg`. Add your actual Khalti QR image with that exact filename; it was not included in the uploaded assets available for this package.
3. The Nabil Bank payment option is now included. The QR image shows the code only; the account-holder name and account number are not displayed.
4. Check that Firebase Realtime Database and Authentication rules remain configured for your project.
5. Test a small order and the admin status update before sharing the site publicly.
6. Never publish admin passwords or private credentials in source files.

The redesign keeps the existing JavaScript element IDs and ordering workflow. It does not change your package prices or Firebase database structure.
