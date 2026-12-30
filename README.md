# Hospitania — Pharmacy E-commerce Demo

Academic full-stack project using React (Vite), Node.js/Express and MySQL.

## Features
- Responsive product catalogue, search and category filter
- Shopping cart and quantity controls
- Demo checkout and order creation
- REST API, MySQL persistence and seeded sample catalogue
- Prescription-required demo products are blocked from checkout

## Safety scope
This is an educational prototype, not a licensed online pharmacy. It does not dispense medicines, verify prescriptions, accept payments or arrange delivery. Do not use with real customers or real medicine fulfilment without required licences, pharmacist oversight, privacy/security review and jurisdiction-specific legal compliance. Sample products are illustrative only.

## Requirements
Node.js 20+, npm, MySQL 8+.

## Database
Run:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p hospitania < database/seed.sql
```

## Start backend
```bash
cd server
copy .env.example .env
```
Edit `.env` with your MySQL password, then:
```bash
npm install
npm run dev
```
API: http://localhost:5000

## Start frontend (second terminal)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173

## GitHub upload on Windows
Extract the ZIP, create an empty GitHub repository named `hospitania`, then use Add file > Upload files to upload the project contents. If `.gitignore` is rejected as hidden, create it directly on GitHub with Add file > Create new file and name it `.gitignore`. Never upload `.env`, `node_modules`, passwords or private data.
