# Session 1–2 Book Category API

Express API practice for the BED October 2026 Session 1 and Session 2 labs.

## Lab 1–5 coverage

| Lab | Work in this repository |
| --- | --- |
| 1. Tools and GitHub | Node/npm project, Git ignore rules, and this public classwork repo |
| 2. Your Server | Express welcome, categories, and about routes |
| 3. SQL Server | NPBookstore database connection check |
| 4. Connection | `dotenv` reads local settings from `.env`; `.env` is ignored by Git |
| 5. Routes | Parameterized Author and Publisher CRUD routes |

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set your SQL Server login in `DB_USER` and `DB_PASSWORD`.
3. Make sure the SQL Server instance is running and has the `NPBookstore` database and tables.
4. Start the API with `npm start`.
5. Open `http://localhost:3000` or send the requests below from Postman.

The `.env` file is ignored by Git. Do not commit it or put real passwords in source code.

## Session 1 routes

| Method | Path | Result |
| --- | --- | --- |
| GET | `/` | Welcome message |
| GET | `/categories` | Three sample book categories |
| GET | `/about` | API description |
| GET | `/db-test` | Database connection check and author count |

## Session 2 Author routes

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/authors` | None | List authors |
| GET | `/authors/:id` | None | One author; 400 for invalid ID, 404 if missing |
| POST | `/authors` | `{ "authorId": 900, "name": "Test Author" }` | Creates an author; 201 |
| PUT | `/authors/:id` | `{ "name": "Updated Name" }` | Updates the author; 404 if missing |
| DELETE | `/authors/:id` | None | Deletes the author; 204 if successful |

## Session 2 Publisher practice

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/publishers` | None | List publishers |
| GET | `/publishers/:publisherId` | None | One publisher; 400 for invalid ID, 404 if missing |
| POST | `/publishers` | `{ "publisherId": 900, "name": "Test Publisher" }` | Creates a publisher; 201 |
| PUT | `/publishers/:publisherId` | `{ "name": "Updated Name" }` | Updates the publisher; 404 if missing |
| DELETE | `/publishers/:publisherId` | None | Deletes the publisher; 204 if successful |

All values sent to SQL Server are parameterized with `request.input()`.
