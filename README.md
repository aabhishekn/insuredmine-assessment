# Policy Management API

- Imports an insurance policy sheet (CSV or XLSX) into MongoDB using a worker thread
- Searches policies by username, and groups policies by user
- Inserts a message into the database at a chosen day and time
- Watches the server's CPU and restarts it at 70% usage

Built with Node.js, Express, MongoDB and Mongoose.

## Setup

You need Node.js 20.19 or newer, and Docker (or your own MongoDB).

```bash
npm install
cp .env.example .env
docker compose up -d
npm start
```

The server runs on http://localhost:3000. `npm start` also starts the CPU monitor; `npm run dev` runs only the server and reloads it when a file changes.

If you use your own MongoDB, set `MONGO_URI` in `.env`.

## APIs

To try them in Postman, import `postman_collection.json`.

### Upload a sheet

`POST /api/upload`: form-data, with the file in the `file` field. Accepts `.csv` and `.xlsx` up to 10 MB.

```bash
curl -F "file=@tests/fixtures/policies.csv" http://localhost:3000/api/upload
```

```json
{ "totalRows": 4, "imported": 4, "failed": 0, "errors": [] }
```

An invalid row is skipped and listed in `errors` with its row number and the reasons.

### Search policies by username

`GET /api/policies/search?username=Maya Iyer`

```bash
curl "http://localhost:3000/api/policies/search?username=Maya%20Iyer"
```

### Policies grouped by user

`GET /api/policies/aggregate`: for each user, the policy count, total premium and list of policies.

```bash
curl http://localhost:3000/api/policies/aggregate
```

### Schedule a message

`POST /api/messages`: inserts the message into the `messages` collection at the given day and time (Indian time, 24-hour format).

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{ "message": "Policy renewal due", "day": "2030-01-05", "time": "10:30" }'
```

To see the inserted messages:

```bash
docker compose exec mongodb mongosh insuredmine --eval "db.messages.find()"
```

### Errors

Errors look like `{ "error": "username is required" }`, with status 400 (wrong input), 404 (not found), 413 (file too large) or 500.

## How the upload works

1. Multer saves the file to a temporary folder.
2. The main thread starts a worker thread and passes it the file path.
3. The worker reads the file, checks each row and saves the data with its own database connection.
4. The worker sends the counts back, the API responds and the temporary file is deleted.

Reading and checking a large file is heavy work. In a worker thread, it does not block other requests.

## How the CPU monitor works

1. `npm start` runs the monitor, which starts the server as a separate process.
2. Every second, the monitor reads the server's CPU usage and prints it.
3. After three readings in a row of 70% or more, it restarts the server.
4. The server gets time to finish running requests. If it is stuck, it is forced to stop after 12 seconds.

The monitor is a separate process because a server stuck at 100% CPU cannot check or restart itself.

To see a restart, stop the running server and start it with an artificial CPU load:

```bash
node --env-file=.env --require ./tests/helpers/highCpu.js src/monitor.js
```

## How scheduled messages work

1. The API saves the message in `scheduledmessages` with the status `pending`.
2. Every second, the server looks for pending messages that are due.
3. It inserts them into `messages` and marks them as `done`.

The schedule is stored in the database, so a restart does not lose it. If the server is down at the chosen time, the message is inserted when it starts again. Both records share the same id, so a message is never inserted twice.

## Database

| Collection | Holds | Unique by |
| --- | --- | --- |
| `agents` | Agent name | `name` |
| `accounts` | Account name and type | `name` |
| `lobs` | Policy category | `categoryName` |
| `carriers` | Insurance company | `companyName` |
| `users` | Customer details | `firstname` + `email` + `dob` |
| `policies` | Policy details and the ids of the five records above | `policyNumber` |
| `scheduledmessages` | Messages waiting for their time | |
| `messages` | Messages inserted at their time | |

Imported records are updated if they already exist and inserted if not, so uploading the same file again creates no duplicates.

## Assumptions

- **Identifying a user:** `Applicant ID` is empty in the sheet and some emails belong to several people. A user is therefore identified by name, email and date of birth together.
- **Username:** the sheet has no username column, so search uses the full name from the `firstname` column. It ignores upper and lower case.
- **Agent and account:** the policy also stores `agentId` and `accountId`, otherwise those collections would not be linked to anything.
- **Company names ending in `_Copy`:** kept as separate companies, because merging them would be a guess.
- **Extra columns:** city, account type, premium, policy mode, policy type, producer and CSR are stored as optional fields. Columns that are empty in every row are ignored.
- **Blank values:** a blank cell never erases a value that is already saved.
- **Dates:** must be in `YYYY-MM-DD` format, as in the sheet.
- **70% CPU:** means 70% of one CPU core, because JavaScript mainly runs on one core. Three readings in a row are needed, so a short spike does not restart the server.
- **Day and time:** `day` is a full date, because a weekday name would not say which week. The time is Indian time, and must be in the future.

## Tests

Tests need MongoDB running. They use a separate database, `insuredmine_test`.

```bash
npm test
```

## Project structure

```text
src/
  config/        database connection
  models/        Mongoose schemas
  routes/        URLs
  controllers/   request and response handling
  services/      business logic (import, policies, messages, monitor)
  parsers/       CSV and XLSX readers
  workers/       worker thread for the import
  middlewares/   file upload, error handling
  utils/         shared helpers
  server.js      starts the server and the message scheduler
  monitor.js     starts the server and watches its CPU
tests/
```

## With more data

- Read the file in batches instead of loading it all at once.
- Use a queue or a fixed number of workers, so many uploads cannot start many threads.
- Add pagination to the aggregation API, which currently returns all users.
