# Policy Management API

A Node.js server built with Express, MongoDB and Mongoose. It covers both tasks of the assessment:

| Task | What was asked | What to use |
| --- | --- | --- |
| [Task 1](#task-1-policy-data) | Upload an XLSX/CSV sheet into MongoDB with worker threads | `POST /api/upload` |
| | Find policies by username | `GET /api/policies/search` |
| | Aggregated policies by each user | `GET /api/policies/aggregate` |
| [Task 2](#task-2-cpu-monitor-and-scheduled-messages) | Track the server's CPU and restart it at 70% | Runs with `npm start` |
| | Insert a message into the database at a given day and time | `POST /api/messages` |

Both tasks share one server and one database, but neither needs the other. You can [test them separately](#tests).

## Quick start

You need Node.js 20.19 or newer, and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d
npm start
```

The server runs on http://localhost:3000.

- **Your own MongoDB:** skip the `docker compose` step and set `MONGO_URI` in `.env`.
- **Postman:** import `postman_collection.json` to get all four requests.
- **Development:** `npm run dev` starts the server without the CPU monitor and reloads it when a file changes.

---

## Task 1: Policy data

### APIs

#### 1. Upload a sheet

`POST /api/upload`

Send the file as form-data in the `file` field. Accepts `.csv` and `.xlsx`, up to 10 MB.

```bash
curl -F "file=@tests/fixtures/policies.csv" http://localhost:3000/api/upload
```

```json
{ "totalRows": 4, "imported": 4, "failed": 0, "errors": [] }
```

An invalid row is skipped and listed in `errors` with its row number and the reasons.

#### 2. Search policies by username

`GET /api/policies/search?username=<full name>`

```bash
curl "http://localhost:3000/api/policies/search?username=Kiran%20Patil"
```

```json
[
  {
    "policyNumber": "POL-003",
    "startDate": "2024-03-01",
    "endDate": "2024-09-01",
    "user": { "firstname": "Kiran Patil", "email": "shared@example.com" },
    "category": "Personal Auto",
    "company": "Sunrise Insurance",
    "agent": "Neel Shah",
    "account": "Shared Account",
    "premiumAmount": 50,
    "policyMode": 6,
    "policyType": "Single",
    "producer": "Pia Sen",
    "csr": "Ravi Das"
  }
]
```

#### 3. Policies grouped by user

`GET /api/policies/aggregate`

```bash
curl http://localhost:3000/api/policies/aggregate
```

Each user has a policy count, total premium and list of policies:

```json
{
  "user": { "firstname": "Kiran Patil", "email": "shared@example.com" },
  "policyCount": 1,
  "totalPremium": 50,
  "policies": [
    {
      "policyNumber": "POL-003",
      "startDate": "2024-03-01",
      "endDate": "2024-09-01",
      "premiumAmount": 50
    }
  ]
}
```

### How the upload works

1. Multer saves the file to a temporary folder.
2. The main thread starts a worker thread and passes it the file path.
3. The worker reads the file, checks each row and saves the data with its own database connection.
4. The temporary file is deleted and the API returns the counts.

Reading and checking a large file is heavy work. In a worker thread, it does not block other requests.

### Collections

| Collection | Holds | Unique by |
| --- | --- | --- |
| `agents` | Agent name | `name` |
| `users` | Customer details | `firstname` + `email` + `dob` |
| `accounts` | Account name and type | `name` |
| `lobs` | Policy category | `categoryName` |
| `carriers` | Insurance company | `companyName` |
| `policies` | Policy details, and the ids of the five records above | `policyNumber` |

Existing records are updated and new ones are inserted, so uploading the same file again creates no duplicates.

### Files

```text
src/
  routes/
    uploadRoutes.js
    policyRoutes.js
  controllers/
    uploadController.js
    policyController.js
  middlewares/
    uploadFile.js          accepts the file, checks its type and size
  workers/
    importWorker.js        the worker thread
  parsers/
    index.js               picks the parser by file type
    csvParser.js
    xlsxParser.js
  services/
    policyService.js       search and aggregation
    import/
      importRunner.js      starts the worker thread
      sheetReader.js       reads the file, checks its columns
      columnMap.js         sheet columns and our field names
      rowMapper.js         splits a row into six records
      rowValidator.js      finds the errors in a row
      importService.js     runs the import steps
      recordSaver.js       saves without duplicates
  models/
    Agent.js  User.js  Account.js  Lob.js  Carrier.js  Policy.js
    schemaOptions.js       case-insensitive matching

tests/
  upload.test.js
  policies.test.js
  helpers/upload.js
  fixtures/                sample sheets with made-up data
```

---

## Task 2: CPU monitor and scheduled messages

### CPU monitor

`npm start` runs the monitor, which starts the server as a separate process.

1. Every second, the monitor reads the server's CPU usage and prints it.
2. After three readings in a row of 70% or more, it restarts the server.
3. The server gets time to finish running requests. If it is stuck, it is forced to stop after 12 seconds.

The monitor is a separate process because a server stuck at 100% CPU cannot check or restart itself.

**See it restart:** stop the running server, then start it with an artificial CPU load:

```bash
node --env-file=.env --require ./tests/helpers/highCpu.js src/monitor.js
```

```text
Server running on port 3000
CPU: 104.0%
CPU: 100.0%
CPU: 97.0%
CPU is too high, restarting the server
Server stopping
Server stopped
MongoDB connected
Server running on port 3000
```

### Schedule a message

`POST /api/messages`

| Field | Format | Example |
| --- | --- | --- |
| `message` | Text | `Policy renewal due` |
| `day` | `YYYY-MM-DD` | `2030-01-05` |
| `time` | `HH:mm`, 24-hour, Indian time | `10:30` |

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{ "message": "Policy renewal due", "day": "2030-01-05", "time": "10:30" }'
```

To try it, choose a time a minute or two from now. After that time, see the inserted message:

```bash
docker compose exec mongodb mongosh insuredmine --eval "db.messages.find()"
```

**How it works**

1. The API saves the message in `scheduledmessages` with the status `pending`.
2. Every second, the server looks for pending messages that are due.
3. It inserts them into `messages` and marks them as `done`.

The schedule is stored in the database, so a restart does not lose it. If the server is down at the chosen time, the message is inserted when it starts again. Both records share the same id, so a message is never inserted twice.

### Files

```text
src/
  monitor.js               starts the server, watches its CPU, restarts it
  routes/
    messageRoutes.js
  controllers/
    messageController.js
  services/
    monitor/
      CpuTracker.js        decides when to restart
      ServerProcess.js     starts, measures and stops the server
    messages/
      scheduleService.js   checks and saves a scheduled message
      messageScheduler.js  inserts messages when they are due
  models/
    ScheduledMessage.js
    Message.js

tests/
  monitor.test.js
  messages.test.js
  helpers/highCpu.js       artificial CPU load
```

---

## Shared by both tasks

```text
src/
  server.js                connects to MongoDB, starts and stops the server
  app.js                   Express app and routes
  config/database.js       database connection
  middlewares/errorHandler.js
  utils/HttpError.js       error with a status code
  utils/date.js            checks that a date is real

tests/helpers/database.js  connects to the test database and clears it
```

Errors look like `{ "error": "username is required" }`:

| Status | Meaning |
| --- | --- |
| 400 | Wrong input |
| 404 | User not found |
| 413 | File larger than 10 MB |
| 500 | Server error |

## Tests

MongoDB must be running. The tests use a separate database, `insuredmine_test`, so your data is safe.

| Command | Runs |
| --- | --- |
| `npm test` | All tests |
| `npm run test:task1` | Upload, search and aggregation |
| `npm run test:task2` | CPU monitor and scheduled messages |

## Assumptions

**Task 1**

- **Identifying a user:** `Applicant ID` is empty in the sheet and some emails belong to several people. A user is therefore identified by name, email and date of birth together.
- **Username:** the sheet has no username column, so search uses the full name from the `firstname` column. It ignores upper and lower case.
- **Agent and account:** the policy also stores `agentId` and `accountId`, otherwise those collections would not be linked to anything.
- **Company names ending in `_Copy`:** kept as separate companies, because merging them would be a guess.
- **Extra columns:** city, account type, premium, policy mode, policy type, producer and CSR are stored as optional fields. Columns that are empty in every row are ignored.
- **Blank values:** a blank cell never erases a value that is already saved.
- **Dates:** must be in `YYYY-MM-DD` format, as in the sheet.

**Task 2**

- **70% CPU:** means 70% of one CPU core, because JavaScript mainly runs on one core. Three readings in a row are needed, so a short spike does not restart the server.
- **Day and time:** `day` is a full date, because a weekday name would not say which week. The time is Indian time, and must be in the future.

## Possible improvements

- Read very large files in batches instead of loading them all at once.
- Use a queue or a fixed number of workers, so many uploads cannot start many threads.
- Add pagination to the aggregation API, which currently returns all users.
