const response = await fetch('https://www.googleapis.com/discovery/v1/apis/firebase/v1beta1/rest')
const spec = await response.json()

function walk(resources, prefix) {
  for (const [name, value] of Object.entries(resources || {})) {
    const methods = Object.entries(value.methods || {}).map(([method, info]) => `${method} ${info.httpMethod} ${info.path}`)
    if (methods.length) console.log(prefix + name)
    for (const line of methods) console.log(' ', line)
    if (value.resources) walk(value.resources, `${prefix}${name}.`)
  }
}

walk(spec.resources, '')
