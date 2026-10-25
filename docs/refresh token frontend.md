# Implementation Specification: Persistent Authentication and Refresh Token Rotation — Frontend

## Objective

Implement persistent authentication in the existing React application, integrating with the Java/Javalin backend's refresh-token rotation protocol.

Users should remain logged in across browser restarts and access-token expiration as long as the server-side refresh session remains valid.

The frontend must restore authentication on application startup, refresh access tokens when appropriate, retry eligible failed requests safely, and clear authentication state when the session is definitively invalid.

**Before making changes:** inspect the current React structure, routing library, authentication context/store, login/logout components, API client, JWT storage, error handling, and existing tests. Reuse existing patterns and dependencies wherever possible. Do not rewrite unrelated components.

## 1. Authentication model

Implement the following design:

- Access JWT: short-lived, approximately 10 minutes.
- Access-token storage: React memory or the application's existing in-memory authentication store.
- Refresh token: stored exclusively in the backend-issued HttpOnly cookie.
- Refresh token rotation: handled by the backend.
- Session restoration: call `POST /auth/refresh` when the application starts.
- API requests: attach the current access JWT using `Authorization: Bearer <token>`.
- Logout: call the backend logout endpoint and clear local authentication state.

Do not store the refresh token in localStorage, sessionStorage, or JavaScript-readable cookies.

Remove existing access-token localStorage persistence as part of this implementation unless there is a documented, unavoidable compatibility requirement. Do not retain a second, conflicting authentication mechanism.

## 2. Central authentication state

Implement or adapt the existing authentication context/store to expose:

- Current access token.
- Current user information, if already supported.
- Initialization/loading status.
- Authenticated status derived from the current session state.
- Login function.
- Logout function.
- Session restoration function.
- Refresh function.
- Access-token update/clear operations where needed.

Keep the access token in memory. On a full page reload, restore it through the refresh endpoint instead of reading it from persistent browser storage.

Represent initialization explicitly so protected routes do not redirect to login before session restoration completes.

Use the existing state-management library if one is already installed. Do not introduce a new library without a clear need.

## 3. Application startup

When the application starts:

1. Set authentication initialization to loading.
2. Call `POST /auth/refresh` with `credentials: "include"`.
3. If the response is successful, save the returned access token in memory.
4. Load or restore the current user through the existing `/me` or equivalent endpoint if necessary.
5. If the backend returns 401, clear authentication state and treat the user as logged out.
6. If the request fails due to a network error or server error, distinguish the temporary failure from an invalid session. Do not automatically destroy a potentially valid session merely because the server is temporarily unreachable.
7. Finish initialization and render the appropriate application state.

Ensure React Strict Mode and component remounting do not cause harmful duplicate refreshes.

Protected routes must wait for initialization to finish before deciding whether to render the page or redirect to login.

## 4. Login

Preserve the existing login UI and API contract.

On successful login:

- Send the login request with `credentials: "include"`.
- Allow the browser to accept the backend's HttpOnly refresh cookie.
- Store the returned access JWT in memory only.
- Update the user/authentication state.
- Navigate to the existing post-login destination.

Do not attempt to read the refresh cookie from JavaScript. Do not expect the refresh token in the JSON response.

On failed login, display the existing error behavior and do not mark the user authenticated.

## 5. Central API client

Use a shared API client or update the existing one. All authenticated requests should pass through it rather than implementing token-refresh logic separately in components.

For each protected request:

1. Obtain the current access token.
2. If the token is absent, attempt session restoration/refresh if the application permits it.
3. Attach the access token as a Bearer authorization header.
4. Send the original request.
5. If the backend returns 401, attempt a refresh if the request is eligible for authentication recovery.
6. Retry the original request at most once using the new access token.
7. If refresh definitively fails with an invalid/expired session response, clear authentication state and redirect to login using the application's existing routing mechanism.
8. Return the final response or propagate an appropriate error.

Do not refresh on every 403. A 403 generally means the authenticated user lacks permission; it should not automatically trigger a refresh or logout.

The backend should use 401 for missing, invalid, or expired access tokens. Handle any existing nonstandard status-code behavior explicitly until the backend change is deployed.

Never retry a request indefinitely. Preserve the original request's method, body, headers, and relevant options when retrying. Be careful with streaming bodies and non-repeatable request bodies.

For non-idempotent operations, retry only when it is safe to do so. Where necessary, use application-level idempotency keys or avoid automatic retries if the outcome is ambiguous.

## 6. Refresh request coordination

Prevent concurrent refresh attempts from causing token-rotation races.

Implement a shared in-flight refresh promise so requests within the same JavaScript context await the same refresh operation.

When refresh succeeds:

- Update the access token in memory.
- Allow waiting requests to continue using the new token.
- Ensure the new cookie is accepted by the browser.

When refresh fails:

- Clear the shared in-flight promise.
- Clear authentication state only when the session is definitively invalid.
- Preserve a recoverable error state for temporary network/server failures.

Consider cross-tab coordination if the application supports multiple simultaneously open tabs. A simple in-memory promise does not coordinate separate tabs. Do not broadcast access or refresh tokens through localStorage, BroadcastChannel, or other cross-tab mechanisms. If coordination is implemented, use it only to coordinate refresh attempts or signal session-state changes.

Account for the backend's refresh-token rotation and replay-detection policy when designing cross-tab behavior.

## 7. Optional proactive refresh

A proactive refresh before the JWT expires may improve user experience, but reactive refresh on a 401 is sufficient for a basic implementation.

If proactive refresh is implemented:

- Use the JWT expiration claim only as a scheduling hint.
- Refresh a short period before expiration.
- Never trust client-side decoding as validation.
- Avoid multiple timers or duplicate refreshes.
- Clear timers when authentication state changes or the application unmounts.
- Handle sleeping tabs and suspended browsers by rechecking token validity before requests.

Do not introduce unnecessary timer complexity if the existing shared API client already handles expiration reliably.

## 8. Logout

Implement logout through the backend's `POST /auth/logout` endpoint with `credentials: "include"`.

After the logout attempt:

- Clear the in-memory access token.
- Clear current user state.
- Update route/authentication state.
- Prevent further protected requests from using the previous token.

The backend must revoke the server-side refresh session and clear the HttpOnly cookie.

If logout fails because of a network error, still clear the local UI state, but document that server-side revocation could not be confirmed. Do not claim the server session was revoked without a successful backend response.

## 9. Cookie, CORS, and CSRF integration

Use `credentials: "include"` for login, refresh, and logout requests that rely on cookies.

Coordinate with the backend implementation to ensure:

- The backend allows credentialed requests from the actual frontend origin.
- Cookies have appropriate Secure, HttpOnly, Path, and SameSite attributes.
- The production deployment uses HTTPS.
- Cross-site deployments account for browser third-party-cookie restrictions.
- CSRF protection is implemented where needed for cookie-authenticated endpoints.

If the backend uses a CSRF token, implement the corresponding frontend flow. Do not disable CSRF protection merely to make refresh requests work.

## 10. Error handling

Differentiate the following situations:

- 401 from a protected API: refresh may be attempted once.
- 403: show an authorization/permission error; do not refresh automatically.
- 401 from refresh: session is invalid or expired; clear authentication state.
- Network failure or 5xx during refresh: temporary failure; offer retry or an appropriate error state.
- 5xx from an API endpoint: show the application's normal server-error behavior.

Prevent redirect loops between protected routes and login. Avoid showing authenticated UI while initialization is unresolved.

## 11. Tests

Add tests using the project's existing test framework.

Cover:

- Successful login stores the access token only in memory.
- Startup restoration succeeds with a valid refresh cookie.
- Startup restoration handles a missing/invalid session.
- Protected routes wait for initialization.
- Expired access tokens trigger refresh and one retry.
- A successful refresh updates the access token.
- Failed refresh does not cause infinite retries.
- 403 responses do not trigger refresh.
- Multiple concurrent requests share one refresh operation.
- Temporary network errors do not incorrectly erase a potentially valid session.
- Logout clears frontend state and calls the backend endpoint.
- Refresh requests use `credentials: "include"`.
- No code reads or writes refresh tokens in localStorage/sessionStorage.
- No stale access token is used after refresh or logout.
- API request bodies and methods are preserved safely during retries.

## 12. Completion criteria

Implementation is complete when:

- Users can remain logged in across browser restarts through the refresh cookie.
- Access tokens are held in memory and refreshed as required.
- Expired sessions result in a clean transition to the logged-out state.
- Protected routes handle initialization correctly.
- Refresh and retry logic is centralized and concurrency-safe within a tab.
- 401 and 403 are handled differently.
- Logout updates frontend state and calls the backend.
- Tests pass and no unrelated application functionality is broken.

At completion, report changed files, authentication flow, API assumptions, tests run, and any unresolved backend dependencies. Do not claim the implementation is complete if the frontend contract does not match the backend.
