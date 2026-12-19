// Configuration for PathFinder API endpoint.
// When served by Flask locally (e.g. http://127.0.0.1:5000), relative "/api" is used.
// After deploying the backend (e.g. Render / Railway / PythonAnywhere) and frontend to Netlify,
// set window.PATHFINDER_API_URL to your deployed backend URL (without trailing slash).
window.PATHFINDER_CONFIG = {
  API_BASE_URL: window.PATHFINDER_API_URL || (
    window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
      ? "" // same-origin Flask server
      : "" // replace with "https://your-backend.onrender.com" when deployed on Netlify
  )
};
