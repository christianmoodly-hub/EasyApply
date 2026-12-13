const response = await fetch('https://www.googleapis.com/discovery/v1/apis')
const spec = await response.json()
for (const item of spec.items || []) {
  if (/storage|firebase/i.test(item.name) && /storage|firebase/i.test(item.id)) {
    console.log(item.id, item.version, item.discoveryRestUrl)
  }
}
