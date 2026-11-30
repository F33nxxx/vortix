import { forward } from "../_lib/backend.js";

// /api/waitlist, /api/app/login, /api/voucher and the rest of the original back end.
export const onRequest = ({ request }) => forward(request);
