# Library Management System
React, Node.js, Express, MongoDB

## Features
Admin login, add/edit/delete books, search, issue/return, late fine (Rs 5 per day after 14 days).

## Performance
- MongoDB indexes (title, author, ISBN)
- Server-side pagination (15 per page)
- Debounced search with request cancel
- 30 second in-memory cache
- Gzip compression and `lean()` queries
- React lazy loading

## Run (Node 18+ and MongoDB required)
Terminal 1:

    cd server
    npm install
    cp .env.example .env
    npm run seed     # deletes old data, adds 10000 books
    npm start

Terminal 2:

    cd client
    npm install
    npm run dev

Open http://localhost:5173 and log in with `admin` / `admin123`.

## Measure performance
    cd server && npm run bench
