import { forward } from "../_lib/backend.js";

// The member area. The login page itself is the new static /app/login.html.
export const onRequest = ({ request, next }) => {
  const path = new URL(request.url).pathname;
  if (path === "/app/login" || path === "/app/login.html") return next();
  return forward(request);
};
