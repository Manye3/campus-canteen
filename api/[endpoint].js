import { createApp } from "../backend/dist/app.js";

// Reuse one Express app and its quote history for the lifetime of this instance.
export default createApp();
