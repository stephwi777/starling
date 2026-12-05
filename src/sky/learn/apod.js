const DEMO_KEY = 'DEMO_KEY'

export function apodUrl() {
  const key = import.meta.env.VITE_NASA_API_KEY || DEMO_KEY

  return `https://api.nasa.gov/planetary/apod?api_key=${key}`
}

export async function fetchApod(fetcher = fetch) {
  const response = await fetcher(apodUrl())

  if (!response.ok) throw new Error(`APOD request failed with ${response.status}`)

  return response.json()
}
