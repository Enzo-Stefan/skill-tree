import { APP_NAME } from "../brand";

/** The logo: "skill" and a lime dot holding a small skill tree. Letter shapes are from Inter Extra Bold, so it needs no font to load. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg className={className ? `wordmark ${className}` : "wordmark"} viewBox="0 20 278 82" role="img" aria-label={APP_NAME}>
      <path fill="currentColor" d="M28.6 101Q21.6 101 16.3 99Q10.9 97.1 7.5 93.3Q4.2 89.6 3.2 84.4L19 81.9Q20 85.4 22.5 87.3Q24.9 89.1 29.2 89.1Q32.8 89.1 34.9 87.8Q36.9 86.6 36.9 84.5Q36.9 82.6 35.3 81.5Q33.6 80.3 30.2 79.6L20.7 77.8Q12.6 76.2 8.6 72.3Q4.5 68.4 4.5 62.1Q4.5 56.6 7.5 52.7Q10.4 48.9 15.8 46.8Q21.2 44.7 28.6 44.7Q35.4 44.7 40.5 46.6Q45.5 48.4 48.6 51.8Q51.7 55.2 52.6 59.9L37.6 62.3Q36.9 59.5 34.6 58Q32.3 56.4 28.9 56.4Q25.8 56.4 23.7 57.7Q21.5 58.9 21.5 61Q21.5 62.7 22.9 63.9Q24.2 65.2 27.7 65.9L38.1 67.8Q46.2 69.4 50.2 73Q54.2 76.6 54.2 82.6Q54.2 88.2 50.9 92.3Q47.6 96.5 41.8 98.8Q36.1 101 28.6 101M88.4 73.4L78.3 85.5L78.3 65.1L80.8 65.1L96.4 45.4L115.8 45.4L92.9 73.4L88.4 73.4M80 100L62.9 100L62.9 27.2L80 27.2L80 100M116.6 100L96.9 100L82.3 77.2L93.6 65.1M139.3 100L122.2 100L122.2 45.4L139.3 45.4L139.3 100M130.7 39Q127.1 39 124.5 36.6Q121.9 34.2 121.9 30.8Q121.9 27.4 124.5 25Q127.1 22.6 130.7 22.6Q134.4 22.6 137 25Q139.6 27.3 139.6 30.8Q139.6 34.2 137 36.6Q134.4 39 130.7 39M150.5 27.2L167.6 27.2L167.6 100L150.5 100M178.9 27.2L195.9 27.2L195.9 100L178.9 100" />
      <circle cx="241.3" cy="63.6" r="36.4" fill="#b8ff2f"/>
      <g transform="translate(204.9 27.2) scale(0.728)"><g stroke="#000000" strokeWidth="7" fill="none" strokeLinecap="round"><path d="M50 74V50M50 50L29 34M50 50L71 34M50 50V28"/></g><g fill="#000000"><circle cx="50" cy="77" r="10"/><circle cx="28" cy="32" r="10"/><circle cx="72" cy="32" r="10"/><circle cx="50" cy="25" r="10"/></g></g>
    </svg>
  );
}
