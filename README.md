# nexus

A full stack app where users can find games, rate, and log them.

### Stack
- **Frontend**: TypeScript, Next.js, Tailwind CSS
- **Backend**: TypeScript, Bun
- **Database**: PostgreSQL
- **Game data**: IGDB API

### Why I split it up
This started as a single Next.js app. I refactored it into a separate frontend, backend, and database
to better understand the moving parts and architecture of the project, and to allow for scaling in the
future, with the possibility of a mobile app.

### Status
Currently working on the beta with a number of features working, such as:
- Game search and game pages
- Marking games as played
- Ratings and written reviews, with average scores
- Accounts and login
- User pages to view someone's library and reviews

### What's Next
- Home page displaying recent reviews from everyone
