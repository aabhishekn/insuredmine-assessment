# Policy Management API

Imports an insurance policy sheet (CSV or XLSX) into MongoDB, then lets you search and summarise the policies.

Built with Node.js, Express, MongoDB and Mongoose.

## Setup

You need Node.js 20.19 or newer, and Docker (or your own MongoDB).

```bash
npm install
cp .env.example .env
docker compose up -d
npm start
```

The server runs on http://localhost:3000. If you use your own MongoDB, set `MONGO_URI` in `.env`.

## APIs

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

## How the upload works

1. Multer saves the file to a temporary folder.
2. The main thread starts a worker thread and passes it the file path.
3. The worker reads the file, checks each row and saves the data with its own database connection.
4. The worker sends the counts back, the API responds and the temporary file is deleted.

Reading and checking a large file is heavy work. In a worker thread, it does not block other requests.

## Database

| Collection | Holds | Unique by |
| --- | --- | --- |
| `agents` | Agent name | `name` |
| `accounts` | Account name and type | `name` |
| `lobs` | Policy category | `categoryName` |
| `carriers` | Insurance company | `companyName` |
| `users` | Customer details | `firstname` + `email` + `dob` |
| `policies` | Policy details and the ids of the five records above | `policyNumber` |

Records are updated if they already exist and inserted if not, so uploading the same file again creates no duplicates.

## Assumptions

- **Identifying a user:** `Applicant ID` is empty in the sheet and some emails belong to several people. A user is therefore identified by name, email and date of birth together.
- **Username:** the sheet has no username column, so search uses the full name from the `firstname` column. It ignores upper and lower case.
- **Agent and account:** the policy also stores `agentId` and `accountId`, otherwise those collections would not be linked to anything.
- **Company names ending in `_Copy`:** kept as separate companies, because merging them would be a guess.
- **Extra columns:** city, account type, premium, policy mode, policy type, producer and CSR are stored as optional fields. Columns that are empty in every row are ignored.
- **Blank values:** a blank cell never erases a value that is already saved.
- **Dates:** must be in `YYYY-MM-DD` format, as in the sheet.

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
  services/      business logic (import, search, aggregation)
  parsers/       CSV and XLSX readers
  workers/       worker thread for the import
  middlewares/   file upload, error handling
  utils/         shared helpers
tests/
```

## With more data

- Read the file in batches instead of loading it all at once.
- Use a queue or a fixed number of workers, so many uploads cannot start many threads.
- Add pagination to the aggregation API, which currently returns all users.
