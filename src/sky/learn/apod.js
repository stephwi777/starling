const DEMO_KEY = 'DEMO_KEY'

export function apodUrl() {
  return `https://api.nasa.gov/planetary/apod?api_key=${DEMO_KEY}`
}

export async function fetchApod(fetcher = fetch) {
  const response = await fetcher(apodUrl())

  if (!response.ok) throw new Error(`APOD request failed with ${response.status}`)

  return response.json()
}
