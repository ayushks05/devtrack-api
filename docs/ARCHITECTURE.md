# DevTrack – Backend Architecture

**Project:** DevTrack API  
**Architecture style:** Modular monolith with layered application structure  
**API prefix:** `/api/v1`  
**Runtime:** Node.js (ES modules)  
**Framework:** Express.js  
**Database:** MongoDB with Mongoose

---

## 1. Purpose

DevTrack is a developer-focused issue tracking and project management platform. It allows users to create projects, manage project members, report and assign issues, collaborate through comments, and track project activity.

This document describes the backend structure, responsibilities of each layer, request lifecycle, main data relationships, and API organization.

## 2. High-level architecture

DevTrack will begin as a **modular monolith**: one deployable Node.js application, separated into feature modules and clear layers. This keeps development and deployment straightforward while allowing the codebase to grow without putting all logic into route handlers or controllers.

```text
Client (web app, Postman, or other API client)
                  |
                  v
          Express application
                  |
          Global middleware
     (CORS, JSON, cookies, errors)
                  |
                  v
          API routes /v1
                  |
        Authentication / validation
                  |
                  v
              Controller
       (HTTP request and response)
                  |
                  v
               Service
       (business rules and workflows)
                  |
                  v
          Mongoose models
                  |
                  v
              MongoDB
```

A controller handles HTTP concerns. A service contains business rules. Models define and access persisted data. Middleware handles reusable request processing such as authentication, authorization, validation, and error handling.

## 3. Directory structure

```text
devtrack-api/
├── docs/
│   ├── ARCHITECTURE.md
│   └── PROJECT_PLAN.md
├── public/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── project.controller.js
│   │   ├── issue.controller.js
│   │   ├── comment.controller.js
│   │   └── milestone.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── role.middleware.js
│   │   ├── validate.middleware.js
│   │   └── error.middleware.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── project.model.js
│   │   ├── issue.model.js
│   │   ├── comment.model.js
│   │   ├── label.model.js
│   │   ├── milestone.model.js
│   │   └── activity.model.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── project.routes.js
│   │   ├── issue.routes.js
│   │   ├── comment.routes.js
│   │   └── milestone.routes.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── project.service.js
│   │   ├── issue.service.js
│   │   ├── comment.service.js
│   │   └── milestone.service.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   └── asyncHandler.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── project.validator.js
│   │   └── issue.validator.js
│   ├── app.js
│   └── server.js
├── tests/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Create files as they become necessary; the structure is the target layout, not a requirement to create every file on day one.

## 4. Responsibilities by layer

### `server.js`

- Loads environment configuration.
- Connects to MongoDB.
- Starts the HTTP server only after a successful database connection.
- Handles process-level startup and shutdown concerns.

### `app.js`

- Creates and configures the Express application.
- Registers common middleware.
- Mounts versioned API routes.
- Registers the not-found handler and central error middleware.
- Does not start the HTTP server or connect to MongoDB.

### `config/`

Contains application configuration and infrastructure setup, such as the Mongoose database connection.

### `routes/`

Defines HTTP methods and URL paths, then connects each endpoint to the required middleware and controller. Routes should remain small and should not contain database queries or business rules.

### `controllers/`

Reads validated request data, calls the appropriate service, and sends an HTTP response. Controllers should not contain large business workflows.

### `services/`

Contains business rules and workflows. For example, the project service checks whether the current user can add a member to a project before updating the project.

### `models/`

Defines Mongoose schemas, indexes, references, and model-level validation. Models represent persisted data; they should not handle Express request or response objects.

### `middlewares/`

Contains reusable request-processing functions, including authentication, project-role authorization, request validation, not-found handling, and centralized error handling.

### `validators/`

Defines request schemas for incoming data, using a validation library such as Zod or Joi. Validation should happen before controller logic.

### `utils/`

Contains small reusable helpers, such as a consistent API response format, application error class, and asynchronous controller wrapper.

### `tests/`

Contains automated tests for services and API endpoints. Use a separate test database or isolated test environment.

## 5. Request lifecycle

Example: `POST /api/v1/projects/:projectId/issues`

1. The client sends an HTTP request with an access token and issue details.
2. Express parses JSON and runs global middleware.
3. The router matches the endpoint.
4. Authentication middleware verifies the access token and attaches the authenticated user to the request.
5. Validation middleware checks the request parameters and body.
6. The controller passes the authenticated user and validated data to the issue service.
7. The issue service verifies that the user is a member of the project and is allowed to create an issue.
8. The service creates the issue through the Issue model and, when appropriate, records an activity entry.
9. The controller returns a consistent success response.
10. Errors are passed to the central error middleware and converted into consistent HTTP error responses.

## 6. Main data model relationships

The initial domain model will include:

- **User:** account identity, password hash, profile, and account status.
- **Project:** project name, description, owner, members, and settings.
- **Issue:** project, title, description, status, priority, reporter, assignee, labels, and optional due date.
- **Comment:** issue, author, content, and timestamps.
- **Label:** project, name, and optional visual color.
- **Milestone:** project, title, description, due date, and status.
- **Activity:** project, actor, action, target type, target ID, and timestamp.

Conceptual relationships:

```text
User 1 -------- many Projects (as owner)
User many ----- many Projects (as member)
Project 1 ----- many Issues
Project 1 ----- many Labels
Project 1 ----- many Milestones
Issue 1 ------- many Comments
Issue many ---- many Labels
Project 1 ----- many Activity records
User 1 -------- many Comments
User 1 -------- many Activity records (as actor)
```

Use MongoDB ObjectId references for relationships that need independent querying. For many-to-many membership and issue-label relationships, choose a consistent representation and validate it in the service layer. Avoid duplicating large user or project documents inside other documents.

## 7. Initial API organization

All endpoints are versioned under `/api/v1`.

| Resource | Example endpoints | Purpose |
|---|---|---|
| Health | `GET /health` | Check API availability |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh` | Account access and token lifecycle |
| Users | `GET /users/me`, `PATCH /users/me` | Current-user profile |
| Projects | `POST /projects`, `GET /projects`, `GET /projects/:projectId`, `PATCH /projects/:projectId`, `DELETE /projects/:projectId` | Project management |
| Members | `POST /projects/:projectId/members`, `DELETE /projects/:projectId/members/:userId` | Team membership |
| Issues | `POST /projects/:projectId/issues`, `GET /projects/:projectId/issues`, `GET /issues/:issueId`, `PATCH /issues/:issueId`, `DELETE /issues/:issueId` | Issue management |
| Comments | `POST /issues/:issueId/comments`, `GET /issues/:issueId/comments`, `PATCH /comments/:commentId`, `DELETE /comments/:commentId` | Issue discussions |
| Labels | `POST /projects/:projectId/labels`, `GET /projects/:projectId/labels` | Project labels |
| Milestones | `POST /projects/:projectId/milestones`, `GET /projects/:projectId/milestones` | Delivery targets |

This is the planned API surface. Implement endpoints incrementally and adjust names when the detailed API contract is written.

## 8. Authentication and authorization

- Store passwords only as secure password hashes; never store plaintext passwords.
- Use short-lived access tokens and a carefully designed refresh-token flow.
- Keep signing secrets and database credentials in environment variables.
- Authentication answers: **Who is making this request?**
- Authorization answers: **Is this user allowed to perform this action on this project or issue?**
- Enforce project membership and role checks on the server for every protected operation. Do not trust a role or user ID supplied by the client.
- Restrict sensitive actions, such as project deletion and member-role changes, to authorized project roles.

## 9. Error handling and response conventions

Use one central error middleware. Pass errors to it rather than sending different ad-hoc error formats from every route.

Suggested success response:

```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "issue": {}
  }
}
```

Suggested error response:

```json
{
  "success": false,
  "message": "You do not have permission to perform this action",
  "errors": []
}
```

Use appropriate HTTP status codes, including `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, and `500`. Do not expose stack traces, secrets, or internal database details in production responses.

## 10. Configuration and environment variables

Keep local secrets in `.env`, which must be excluded from Git. Commit only `.env.example` with placeholder values.

Initial variables:

```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
CORS_ORIGIN=http://localhost:5173
```

Add token secrets, cookie settings, and external-service credentials when those features are implemented. Validate required environment variables at application startup.

## 11. Security, reliability, and quality

- Validate all incoming parameters, query strings, and request bodies.
- Apply rate limits to sensitive endpoints such as login and registration.
- Configure CORS for known frontend origins rather than allowing every origin in production.
- Use secure cookie settings if refresh tokens are stored in cookies.
- Add indexes for frequently queried fields, such as project IDs, issue status, assignee, and timestamps, based on actual query patterns.
- Use pagination for potentially large lists.
- Avoid returning password hashes or token secrets in API responses.
- Write tests for authentication, project permissions, and issue workflows.
- Document endpoints with OpenAPI/Swagger when the core API routes are established.

## 12. Architectural decisions

1. **Modular monolith first:** one service and one deployment are appropriate for the initial portfolio project. Split into services only when there is a demonstrated need.
2. **Layered responsibilities:** routes, middleware, controllers, services, and models have distinct jobs.
3. **REST API with versioning:** endpoints use resource-oriented URLs under `/api/v1`.
4. **MongoDB references:** use references where records have independent lifecycles or need separate queries.
5. **Centralized error handling:** errors follow a predictable response format.
6. **Incremental implementation:** build and test authentication first, then projects, memberships, issues, collaboration, and operational features.

---

## 13. Implementation order

1. Application bootstrap, environment validation, database connection, and health endpoint.
2. User model, registration, login, authentication middleware, and current-user endpoint.
3. Project model, project CRUD, and project membership/roles.
4. Issue model, issue CRUD, assignment, status, priority, filtering, and pagination.
5. Comments, labels, milestones, and activity history.
6. Security hardening, automated tests, API documentation, and deployment.

**Status:** Initial architecture. Update this document when implementation decisions change.
