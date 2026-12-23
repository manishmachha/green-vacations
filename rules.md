# Green vacations – Development Rules & Engineering Standards

These rules define the mandatory coding standards, architectural principles, UI/UX guidelines, and development practices for the Green vacations application.

All developers and AI coding assistants must follow these guidelines when creating, modifying, or reviewing code.

---

# 1. Technology Stack

The application must use the following technology stack.

| Layer                | Technology                       |
| -------------------- | -------------------------------- |
| Frontend             | Angular                          |
| Frontend Language    | TypeScript                       |
| UI Styling           | Tailwind CSS                     |
| Frontend Reactivity  | Angular Signals                  |
| Reactive Programming | RxJS                             |
| State Management     | NgRx concepts                    |
| Backend Runtime      | Node.js                          |
| Backend Framework    | Express.js                       |
| Backend Language     | TypeScript                       |
| Database             | MySQL                            |
| API Architecture     | REST APIs                        |
| Authentication       | Token-based authentication       |
| Authorization        | Role-Based Access Control (RBAC) |

Do not introduce additional frameworks or libraries without a genuine requirement.

Prefer native Angular, TypeScript, Node.js, and Express capabilities wherever possible.

# 2. Core Coding Principles

Code quality and readability are higher priorities than writing fewer lines of code.

Follow these principles throughout the application.

### 2.1 Clean Code

- Write clean, readable, and self-explanatory code.
- Keep functions small and focused.
- Use meaningful variable, method, class, and interface names.
- Avoid unnecessarily complicated logic.
- Avoid deeply nested conditions.
- Avoid unnecessarily long methods.
- Follow the Single Responsibility Principle.
- Follow DRY (Don't Repeat Yourself).
- Follow SOLID principles wherever applicable.
- Prefer simple solutions over clever implementations.
- Avoid premature optimization.
- Avoid unnecessary abstractions.
- Do not introduce unnecessary dependencies.

### 2.2 Code Readability

Every developer should be able to understand the code without requiring extensive explanations.

- Maintain consistent formatting.
- Use descriptive naming conventions.
- Keep business logic separate from presentation logic.
- Keep database operations separate from controllers.
- Avoid magic numbers and unexplained string literals.
- Use constants and enums where appropriate.
- Avoid unnecessary one-line expressions that reduce readability.
- Avoid overly generic utility methods.

### 2.3 Comments and Documentation

Comments are mandatory wherever they improve understanding.

- Explain why complex or non-obvious logic exists.
- Document important business rules.
- Document API behavior.
- Explain important architectural decisions.
- Document reusable utilities and shared components.
- Add JSDoc comments to important public methods and interfaces where useful.
- Avoid comments that simply repeat what the code already says.
- Update comments whenever the implementation changes.

The objective is to make the code understandable to developers of all experience levels.

### 2.4 No Code Duplication

- Never duplicate business logic across components or services.
- Create reusable components for common UI elements.
- Create shared services for common functionality.
- Create shared utilities for reusable operations.
- Centralize API error handling.
- Centralize validation logic where appropriate.
- Reuse interfaces, models, DTOs, and types.
- Avoid creating multiple implementations of the same functionality.

# 3. Angular Development Rules

Angular must be implemented using modern Angular development practices.

### 3.1 Angular Architecture

- Use standalone components.
- Use lazy loading for feature modules/routes.
- Follow feature-based folder organization.
- Use dependency injection properly.
- Keep components focused on their responsibilities.
- Move business logic into services.
- Separate API communication from UI components.
- Use shared components for common UI elements.
- Use interfaces and strong TypeScript typing.
- Avoid unnecessary use of `any`.
- Avoid tightly coupled components.

### 3.2 Angular Signals

Angular Signals must be the primary mechanism for managing local reactive UI state.

Use:

- `signal()` for writable state.
- `computed()` for derived state.
- `effect()` only for legitimate side effects.
- Signal-based inputs and outputs where appropriate.
- Signal-based state updates instead of unnecessary manual change detection.

Use signals to ensure automatic and predictable UI updates.

Avoid unnecessary calls to `ChangeDetectorRef.detectChanges()` and manual change detection.

### 3.3 RxJS

RxJS must be used for asynchronous and event-driven operations.

Use RxJS for:

- HTTP requests.
- API response transformations.
- Search input debouncing.
- Event streams.
- Combining asynchronous operations.
- Cancellation of previous requests.
- Complex asynchronous workflows.

Follow these practices:

- Use appropriate RxJS operators.
- Prefer `switchMap` for cancellable search requests.
- Use `debounceTime` for search inputs.
- Use `distinctUntilChanged` to avoid duplicate requests.
- Use `catchError` for stream-level error handling.
- Use `takeUntilDestroyed()` for subscription lifecycle management.
- Avoid nested subscriptions.
- Avoid memory leaks.
- Avoid unnecessary manual subscriptions.

Do not introduce RxJS complexity where Angular Signals provide a simpler solution.

### 3.4 State Management – NgRx Concepts

Follow NgRx-inspired state management principles.

Use:

- Centralized state where appropriate.
- Actions to represent state-changing events.
- Reducer-style predictable state transitions.
- Selectors for derived state.
- Effects for asynchronous side effects.
- Immutable state updates.

Not every component requires global state management.

Use local signals for simple component-level state.

Use shared or centralized state for application-wide concerns such as:

- Authentication.
- Current user.
- User permissions.
- Shopping or booking-related state if introduced.
- Global application configuration.
- Shared data used by multiple features.

Avoid unnecessary state management libraries and boilerplate.

### 3.5 Angular HTTP Interceptors

Implement HTTP interceptors for centralized HTTP request and response handling.

Interceptors should support:

- Authentication token injection.
- Common request headers.
- Centralized HTTP error handling.
- Unauthorized response handling.
- Consistent API behavior.
- Loading indicators where appropriate.

Avoid duplicating authentication and error-handling logic inside individual API services.

### 3.6 Authentication & Route Guards

Implement proper authentication and authorization.

Use:

- Authentication guards.
- Role-based route guards.
- Permission-based access checks where required.
- Appropriate redirects for unauthorized users.
- Separate admin and customer route protection.

Public pages must remain accessible without authentication.

Customer-only pages must require authentication.

Administrative pages must require appropriate administrative roles.

Important: Frontend route guards are not security boundaries by themselves. Every protected backend API must independently validate authentication and authorization.

# 4. Angular Project Structure

Maintain a clean, modular, feature-based project structure.

Recommended structure:

```text
src/
├── app/
│   ├── core/
│   │   ├── auth/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── services/
│   │   ├── models/
│   │   └── config/
│   │
│   ├── shared/
│   │   ├── components/
│   │   ├── directives/
│   │   ├── pipes/
│   │   ├── services/
│   │   ├── models/
│   │   └── utils/
│   │
│   ├── features/
│   │   ├── home/
│   │   ├── explore/
│   │   ├── products/
│   │   ├── destinations/
│   │   ├── trending/
│   │   ├── offers/
│   │   ├── account/
│   │   ├── authentication/
│   │   └── admin/
│   │       ├── dashboard/
│   │       ├── products/
│   │       ├── categories/
│   │       ├── destinations/
│   │       ├── itineraries/
│   │       ├── offers/
│   │       ├── cms/
│   │       └── users/
│   │
│   ├── layout/
│   │   ├── public-layout/
│   │   ├── admin-layout/
│   │   └── auth-layout/
│   │
│   ├── app.routes.ts
│   └── app.config.ts
│
├── assets/
├── environments/
└── styles/
```

Each feature should maintain its own components, services, models, and state management when required.

Do not place all components or services inside a single folder.

# 5. Backend Development Rules

Use Node.js, Express.js, and TypeScript.

The backend must follow a modular, layered architecture.

### 5.1 Backend Architecture

Separate responsibilities into the following layers:

1. Routes
2. Controllers
3. Services
4. Repositories
5. Models / Entities
6. DTOs
7. Validators
8. Middleware
9. Exceptions
10. Utilities
11. Configuration

Responsibilities:

**Routes**

- Define API endpoints.
- Attach authentication and authorization middleware.
- Apply request validation.

**Controllers**

- Handle HTTP requests and responses.
- Extract request information.
- Call appropriate services.
- Return standardized API responses.
- Avoid business logic.

**Services**

- Contain business logic.
- Coordinate operations.
- Apply business validations.
- Handle application workflows.

**Repositories**

- Handle database operations.
- Encapsulate SQL queries.
- Keep database logic outside services and controllers.

**Validators**

- Validate incoming request data.
- Validate request parameters and query strings.
- Return meaningful validation errors.

**Middleware**

- Authentication.
- Authorization.
- Request logging.
- Error handling.
- Request validation.
- Other cross-cutting concerns.

### 5.2 Backend Folder Structure

Recommended structure:

```text
backend/
├── src/
│   ├── config/
│   ├── core/
│   │   ├── exceptions/
│   │   ├── middleware/
│   │   ├── responses/
│   │   ├── constants/
│   │   ├── interfaces/
│   │   └── utils/
│   │
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── connection.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── destinations/
│   │   ├── itineraries/
│   │   ├── offers/
│   │   ├── cms/
│   │   └── admin/
│   │
│   ├── app.ts
│   └── server.ts
│
├── uploads/
├── .env
├── .env.example
└── package.json
```

Each backend module should have a consistent structure.

Example:

```text
products/
├── product.routes.ts
├── product.controller.ts
├── product.service.ts
├── product.repository.ts
├── product.validator.ts
├── product.dto.ts
├── product.model.ts
├── product.interface.ts
└── product.constants.ts
```

Do not create unnecessary files. Introduce additional files only when they provide a clear separation of responsibility.

# 6. Exception Handling & Error Management

Exception handling is a critical requirement.

The application must have a centralized and consistent error-handling architecture.

### 6.1 Custom Exception Classes

Create dedicated exception classes for specific error scenarios.

Prefer multiple small, meaningful leaf exception classes over one generic exception class.

Examples:

- ValidationException
- InvalidRequestException
- MissingRequiredFieldException
- InvalidEmailException
- InvalidPasswordException
- AuthenticationException
- InvalidCredentialsException
- TokenExpiredException
- TokenInvalidException
- UnauthorizedException
- ForbiddenException
- InsufficientPermissionsException
- ResourceNotFoundException
- UserNotFoundException
- ProductNotFoundException
- CategoryNotFoundException
- DestinationNotFoundException
- ItineraryNotFoundException
- OfferNotFoundException
- ResourceAlreadyExistsException
- DuplicateEmailException
- DuplicateProductException
- DatabaseException
- DatabaseConnectionException
- DatabaseConstraintException
- TransactionFailedException
- FileUploadException
- UnsupportedFileTypeException
- FileSizeExceededException
- ExternalServiceException
- RateLimitExceededException
- InternalServerException

Create additional exception classes whenever a meaningful and distinct error scenario exists.

Do not create unnecessary classes for trivial variations that can be represented through an existing exception.

### 6.2 Exception Structure

Every custom exception should contain:

- Unique error code.
- HTTP status code.
- Human-readable message.
- Optional detailed information.
- Optional validation errors.
- Original cause where applicable.

Example:

```typescript
export class ProductNotFoundException extends AppException {
  constructor(productId: number) {
    super({
      errorCode: "PRODUCT_NOT_FOUND",
      statusCode: 404,
      message: `Product with ID ${productId} was not found.`,
    });
  }
}
```

### 6.3 Standard API Error Response

All backend APIs must return errors using a consistent response structure.

Example:

```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "status": 404,
    "message": "The requested product was not found.",
    "details": null
  },
  "timestamp": "2026-11-24T12:00:00.000Z",
  "path": "/api/products/100"
}
```

Validation errors should provide field-level details.

Example:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "status": 400,
    "message": "One or more fields are invalid.",
    "details": [
      {
        "field": "email",
        "code": "INVALID_EMAIL",
        "message": "Please provide a valid email address."
      }
    ]
  }
}
```

### 6.4 Global Exception Middleware

Implement centralized Express error-handling middleware.

It must:

- Catch application exceptions.
- Handle unexpected errors.
- Map exceptions to HTTP status codes.
- Return standardized error responses.
- Log internal errors.
- Avoid exposing stack traces in production.
- Preserve meaningful error messages.
- Handle database errors appropriately.

Never silently swallow exceptions.

Never return HTTP 200 for failed operations.

# 7. Database Development Rules

Use MySQL as the primary database.

Follow these practices:

- Use consistent table and column naming.
- Use appropriate primary keys.
- Define foreign key relationships.
- Add indexes for frequently queried columns.
- Use transactions for multi-step operations.
- Use parameterized SQL queries.
- Prevent SQL injection.
- Avoid unnecessary database queries.
- Avoid N+1 query patterns.
- Use pagination for large datasets.
- Maintain database migrations.
- Use appropriate data types.
- Apply unique constraints where required.
- Store timestamps consistently.
- Never hardcode database credentials.

Keep database configuration in environment variables.

Do not execute SQL directly inside controllers.

# 8. API Development Standards

All backend APIs must follow REST principles.

Recommended API structure:

```text
/api/v1/auth
/api/v1/users
/api/v1/products
/api/v1/categories
/api/v1/destinations
/api/v1/itineraries
/api/v1/offers
/api/v1/cms
/api/v1/admin
```

### API Guidelines

- Use appropriate HTTP methods.
- Use meaningful endpoint names.
- Use correct HTTP status codes.
- Implement request validation.
- Implement pagination where necessary.
- Support filtering and sorting where relevant.
- Keep response formats consistent.
- Avoid exposing internal database structures.
- Use DTOs to control request and response data.
- Handle invalid requests gracefully.
- Version APIs to support future changes.

### Standard Success Response

```json
{
  "success": true,
  "message": "Product retrieved successfully.",
  "data": {},
  "timestamp": "2026-11-24T12:00:00.000Z"
}
```

# 9. UI/UX Design Standards

Green vacations must have a modern, minimal, premium-looking travel website design.

The visual experience should feel clean, elegant, interactive, and trustworthy.

### 9.1 Design Theme

Primary design direction:

- Modern minimal design.
- Green accent color.
- Clean white and neutral backgrounds.
- Subtle borders.
- Soft shadows.
- Rounded corners.
- Consistent spacing.
- Clear typography.
- High-quality travel imagery.
- Proper visual hierarchy.

Use green as the primary brand accent.

Avoid excessive colors and unnecessary visual decorations.

Maintain consistent design tokens for:

- Primary colors.
- Secondary colors.
- Background colors.
- Text colors.
- Border colors.
- Typography.
- Spacing.
- Border radius.
- Shadows.

### 9.2 Tailwind CSS

Use Tailwind CSS for styling.

Rules:

- Prefer utility classes.
- Reuse common styling through reusable components and appropriate shared styles.
- Avoid excessive custom CSS.
- Avoid inline styles unless necessary.
- Maintain consistent spacing and typography.
- Avoid conflicting utility classes.
- Use responsive utility variants.
- Use shared theme configuration or design tokens.

### 9.3 Responsive Design

100% responsive design is mandatory.

The application must work properly on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Use mobile-first responsive development.

Ensure:

- No horizontal overflow.
- No overlapping elements.
- Proper mobile navigation.
- Responsive grids.
- Responsive typography.
- Properly sized images.
- Touch-friendly controls.
- Responsive dialogs and forms.
- Proper table handling on smaller screens.

Never consider a feature complete until it works on all three screen categories.

### 9.4 Animations & Transitions

The application should feel interactive and satisfying.

Use subtle animations and transitions for:

- Button interactions.
- Hover effects.
- Card interactions.
- Navigation transitions.
- Dialog appearance.
- Dropdown menus.
- Image transitions.
- Loading states.
- Expandable sections.
- Page transitions where appropriate.

Animations should be:

- Smooth.
- Fast.
- Consistent.
- Purposeful.
- Non-disruptive.

Avoid excessive animations.

Respect the user's reduced-motion preferences.

### 9.5 Skeleton Loaders

Skeleton loaders are mandatory for data-driven interfaces.

Use skeleton loaders for:

- Product cards.
- Product detail pages.
- Destination collections.
- Trending sections.
- Offers.
- Dashboard statistics.
- Tables.
- User lists.
- Search results.

Avoid displaying blank screens while loading data.

Use meaningful loading, empty, and error states.

# 10. Reusable Components

Build a reusable component library.

Common components should include:

- Buttons.
- Inputs.
- Select dropdowns.
- Search bars.
- Filter panels.
- Product cards.
- Destination cards.
- Category cards.
- Pagination.
- Infinite scroll loader.
- Skeleton loaders.
- Confirmation dialogs.
- Alert dialogs.
- Toast notifications.
- Modal dialogs.
- Dropdown menus.
- Tabs.
- Breadcrumbs.
- Empty states.
- Error states.
- Loading indicators.
- Image galleries.

Components should be configurable through inputs and outputs.

Avoid duplicating UI implementations across customer and admin modules.

Maintain consistent visual behavior throughout the application.

# 11. Search, Filter, Sort & Pagination

Search, filtering, sorting, and pagination should be implemented wherever they improve usability.

### Search

- Provide search for large collections.
- Use debouncing.
- Avoid unnecessary API requests.
- Support relevant searchable fields.
- Display meaningful empty results.
- Allow clearing search criteria.

### Filtering

Implement appropriate filters for:

- Products.
- Categories.
- Destinations.
- Users.
- Offers.
- Administrative listings.

Filters should support combining multiple criteria.

### Sorting

Provide relevant sorting options.

Examples:

- Name.
- Created date.
- Updated date.
- Price.
- Popularity.
- Status.

### Pagination

Use pagination for large datasets.

Pagination should include:

- Current page.
- Page size.
- Total records.
- Total pages.
- Previous and next navigation.

### Infinite Scroll

Use infinite scrolling for customer-facing discovery experiences where continuous browsing provides a better experience.

Examples:

- Explore packages.
- Trending products.
- Destination collections.
- Recommended products.

Use conventional pagination for administrative data tables and management screens where direct page navigation is important.

Avoid implementing both infinite scrolling and pagination unnecessarily for the same listing.

# 12. Confirmation Dialogs & User Feedback

All important destructive or irreversible actions must require confirmation.

Examples:

- Delete product.
- Delete category.
- Delete destination.
- Delete itinerary.
- Delete offer.
- Delete CMS page.
- Deactivate user.
- Remove important content.
- Perform bulk deletion.

Confirmation dialogs should:

- Clearly describe the action.
- Explain the consequence.
- Provide Cancel and Confirm actions.
- Prevent accidental duplicate submissions.
- Show loading states during execution.
- Display success or failure feedback.

Use toast notifications for appropriate operations.

Avoid browser-native `alert()`, `confirm()`, and `prompt()` dialogs.

# 13. Form Validation

All forms must have proper client-side and server-side validation.

Rules:

- Validate required fields.
- Validate email formats.
- Validate numeric fields.
- Validate minimum and maximum values.
- Validate password requirements.
- Validate file types and sizes.
- Display meaningful validation messages.
- Highlight invalid fields.
- Prevent duplicate submissions.
- Preserve entered values when appropriate.

Backend validation is mandatory even when frontend validation exists.

Never rely exclusively on frontend validation.

# 14. Authentication & Security

Security must be implemented at both frontend and backend levels.

Requirements:

- Secure password hashing.
- Proper token validation.
- Authentication middleware.
- Role-based authorization.
- Permission checks.
- Protected admin APIs.
- Request validation.
- SQL injection prevention.
- XSS protection.
- CSRF protection where applicable.
- Rate limiting for sensitive endpoints.
- Secure HTTP headers.
- CORS configuration.
- Secure environment variable management.

Never store plain-text passwords.

Never expose secrets in frontend code.

Never trust user roles or permissions supplied by the frontend.

# 15. Logging & Monitoring

Implement meaningful application logging.

Log:

- Application startup and shutdown.
- API errors.
- Unexpected exceptions.
- Database connection failures.
- Authentication failures where appropriate.
- Important administrative activities.
- Critical application events.

Do not log:

- Passwords.
- Authentication tokens.
- Database credentials.
- Sensitive personal information.

Use appropriate log levels:

- ERROR
- WARN
- INFO
- DEBUG

Avoid unnecessary console logging in production.

# 16. Performance & Optimization

The application should remain responsive and efficient.

Angular:

- Use lazy loading.
- Use optimized images.
- Avoid unnecessary component rendering.
- Use signals appropriately.
- Use track expressions for repeated lists.
- Avoid unnecessary API calls.
- Use debounced search.
- Implement pagination or infinite scrolling.
- Optimize bundle size.

Backend:

- Use efficient SQL queries.
- Add appropriate indexes.
- Avoid unnecessary database calls.
- Use connection pooling.
- Implement pagination.
- Avoid blocking operations.
- Handle concurrent requests efficiently.

# 17. Testing Policy

Automated unit tests are not required for this project.

Do not create unit test files or introduce unit testing frameworks unless explicitly requested.

However, this does not eliminate the need for:

- Manual functional testing.
- API verification.
- Authentication and authorization verification.
- Form validation verification.
- Responsive UI verification.
- Error handling verification.
- Regression checks for modified functionality.

Do not compromise code quality or validation because unit tests are excluded.

# 18. Development Workflow Rules

Before implementing any feature:

1. Understand the existing project structure.
2. Identify reusable components and services.
3. Review existing coding conventions.
4. Identify the required API contracts.
5. Understand the business requirements.
6. Plan the implementation using the simplest maintainable approach.

During implementation:

- Follow the existing architecture.
- Avoid unnecessary file creation.
- Avoid modifying unrelated functionality.
- Reuse existing utilities.
- Maintain consistent naming.
- Handle loading and error states.
- Validate all user inputs.
- Keep frontend and backend contracts consistent.

After implementation:

- Review modified files.
- Check for duplicated logic.
- Check for unused imports and variables.
- Verify error handling.
- Verify responsive behavior.
- Verify API integration.
- Ensure existing functionality remains intact.

Do not rewrite working code unnecessarily.

Do not introduce breaking changes without a clear requirement.

# 19. AI Coding Assistant Rules

When using AI coding assistants such as Claude Code, Cursor, or Codex, follow these additional instructions:

1. Always read the relevant existing files before modifying them.
2. Never assume the existing project structure.
3. Never generate unnecessary boilerplate.
4. Never create duplicate components or services.
5. Never introduce unnecessary dependencies.
6. Never replace existing working implementations without justification.
7. Follow the business requirements defined in `business.md`.
8. Follow all engineering standards defined in this `rules.md`.
9. Keep implementations simple and maintainable.
10. Explain important architectural decisions when necessary.
11. Do not silently ignore errors.
12. Do not use mock data in production functionality.
13. Do not hardcode API URLs, credentials, or environment-specific values.
14. Keep API contracts consistent across frontend and backend.
15. Implement complete features rather than leaving disconnected UI elements.
16. Ensure every interactive button and control performs its intended action.
17. Do not introduce unit tests unless explicitly requested.
18. Ask for clarification when a business requirement is genuinely ambiguous rather than inventing business rules.

# 20. Final Engineering Philosophy

The most important principle of Green vacations development is:

**Simplicity, readability, maintainability, and user experience come first.**

The application should not become unnecessarily complicated.

Every developer should be able to:

- Understand the project structure quickly.
- Locate the relevant functionality easily.
- Understand business logic without excessive investigation.
- Modify existing features without breaking unrelated functionality.
- Add new features without duplicating existing code.
- Maintain the application without depending on the original developer.

Build Green vacations as a clean, modular, reusable, secure, responsive, and scalable application.

**Write code for the next developer who will maintain it, not just for the developer who writes it today.**
