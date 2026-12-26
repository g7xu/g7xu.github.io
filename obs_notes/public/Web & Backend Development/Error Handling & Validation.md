**Summary**: Handling exceptions across the MVC layers — what can go wrong per layer, status-code mapping, logging, and Spring's @ControllerAdvice / @ExceptionHandler.

**Last updated**: 2026-12-25

---

Bugs and errors are inevitable regardless of developer skill. While some problems like `OutOfMemoryError` are unrecoverable system-level failures, most issues are situations the program didn't anticipate. Exceptions give us a structured way to catch and recover from these.

Java distinguishes between checked exceptions (foreseeable environmental failures like `IOException` and JDBC's `SQLException` — the compiler forces you to catch or declare them) and unchecked exceptions (subclasses of `RuntimeException`, such as null references — the compiler does not check them). Spring translates database exceptions into its own unchecked `DataAccessException`, so a repository error can travel up the layers without a `throws` clause on every method. In a web application, both types can occur across every layer.

We need a systematic approach to handle these exceptions at the right layer, log them with enough context to trace root causes, and return consistent, meaningful responses to users -- never exposing raw stack traces or whitelabel error pages.

# Exception Occurrence by Service Layer
**MVC** (Model-View-Controller) separates data and business logic (model), presentation (view), and request handling (controller). In a Spring MVC application the code is layered as Repository, Service and Controller, and we want to make sure we are clear with two questions: what can go wrong, and what is the best practice for handling it?
## Repository Layer
The Repository is responsible for interacting with database. Any Exception around database, such as connection failures, query errors, timeouts, constraint violations.

**Best Practice:**
- catch all client error and throw custom exception
	- Ex. query from user is not found
- Throw default exception
	- Ex. let Spring throw the DataAccessException
## Service Layer
The service layer is used to handle business logic. Any Exception around these should be handled, such as Business logic error, Data integrity, External services error

**Service Error CheatSheet:**
- Client did something wrong (invalid field, business rule violation) -> 400 with error message
- Concurrency conflict (ex. two users modify same thing) -> Retry, or 409 (Conflict) so the client can reload and try again
- [[#Repository Layer]] issue -> Let it propagate upward to [[#Controller Layer]]
- Code error ->  Non-recoverable

**Best Practice:**
- client error should be thrown using custom exception and additional info
- Any non-recoverable exception should be propagated, because it usually comes from the system or infrastructure and this layer cannot fix it
## Controller Layer
The controller layer handled incoming HTTP request, so handle any exception related to HTTP-related check. The controller is the first line of defense where the incoming HTTP request hits the application and it's where we catch and translate the errors into proper status code

**Controller Error CheatSheet:**
- client side problem (sent a `POST` to a `GET` or hits non-existing URL) -> 405 (Method Not Allowed) / 404 (Not Found)
- "you send me garbage" (Required Field Error, Invalid Data in the request, Deserialization Error) -> 400 (bad Request)
- Code Error -> 500 (Internal Server Error) (make sure we log the full stack trace)

**Best Practice:**
- handle anything related to http issues
- All exception should be handled properly
	- Error Response with the matching status code
	- consistent format

## Bubble up mechanism
Exceptions bubble up through layers, with each layer adding additional context. At the end, toward the client, we provide clear and consistent status codes. Throughout the process, we log details for internal transparency across all layers.
![[error_handling_dual_track.svg|697]]
# Exception Handling
Each exception should be handled so that:
- the user understands the situation 
- the developer gets details with the root cause

**We never give the user a whitelabel error page or a stack trace**

**Core strategies:**
- Logging: record details internally
- Error Response: Response to user
- Retry: repeat the operation when the failure is likely transient
- Ignore: do nothing 
- New exception: rethrow with additional info
## Exception Handling Strategy - Logging
- Logs are records of a program's execution, used to troubleshoot and monitor its status
- Crucial aspect of exception handling in web application
	- Logging allows developers to track issues, diagnose problems, and monitor the application's health
	- Proper Logging includes error message, stack trace, and contextual information to aid in debugging and maintenance
- SLF4J or Log4J to standardize the process in java 
## Exception Handling Strategy - Error Response
- Spring provides the application developer with a default exception handling mechanism
	- If we visit the API using browser client, it will return a "white label error page"
	- if we visit the API using machine client, it will return a JSON response
- ErrorMvcAutoConfiguration - injects these beans
	- ErrorPageCustomizer
	- BasicErrorController
	- DefaultErrorViewResolver
	- DefaultErrorAttributes
## Exception Handling Strategy - Retry
- The retry mechanism can improve the resilience of web application by automatically reattempting failed operations 
- Good with dealing with transient issue such as network timeouts or temporary service unavailability 
- Used carelessly it is an anti-pattern: retrying a permanent error wastes work, and retrying an overloaded service adds load
- This strategy should include the following consideration 
	- Back-off policy
	- Limit on the number of retries
	- Handling idempotency to avoid duplicate operations
## Exception Handling Strategy - Ignore
- Sometimes it is appropriate to ignore certain exceptions if they are deemed non-critical or expected under specific conditions
	- when deleting a user account, it is non-critical if the user's session does not exist
- This strategy helps maintain the flow of the application without interruption
- This strategy should be implemented carefully to ensure exceptions are not masked (choose wisely what to suppress and what to show or log)
## Exception Handling Strategy - New Exception
- Re-throwing exceptions allows higher-level components to handle errors appropriately
- (translate an exception)
- This is useful when lower-level components cannot effectively manage the exception or when additional context needs to be provided before handling it
- By re-throwing exceptions, developers can maintain a clean separation of concerns and ensure that exception-handling logic is centralized
# Logging
## motivation 
- debugging and troubleshooting
	- To record exception and errors
	- To display objects (request and response)
- Performance monitoring
	- server speed
- Health and maintenance
	- system health
- Core business checkpoint
	- validation (missing properties)
	- status check (only active users can perform actions)
## Logging format 
- Date and Time: Millisecond precision and easily sortable
- Log Level: ERROR, WARN, INFO, DEBUG, or TRACE
- Process ID
- "-" separator to distinguish the start of actual log messages
- Thread name: Enclosed in square brackets 
- Logger name: source of class name
- The log message
# Error Response
## @ExceptionHandler
- Declared inside a controller, it handles exceptions thrown by methods in that controller
- so we
	- Capture specific exceptions and return custom responses
	- Support handling multiple exception types
- returns a ResponseEntity or custom messages, allowing flexibility in the status and body
- Drawback: covers only that controller, unless the method lives in a `@ControllerAdvice` class
# HandlerExceptionResolver
- The Spring MVC interface behind the annotations: Spring runs a chain of resolvers, and one of them calls the `@ExceptionHandler` methods
- Implementing it directly is the older approach
- Resolves exceptions thrown while a request is mapped or handled
- Allow us to implement a uniform exception handling mechanism
# @ControllerAdvice
- Popular choice
- consolidate multiple, scattered @ExceptionHandler methods into one global error handling component
- Handlers can return a ResponseEntity, so every controller shares one error format

## Related pages
- [[Spring Framework]]
- [[Unit Testing]]
