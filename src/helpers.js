const fs = require('fs');
const sparkly = require('sparkly')
const gunzip = require('gunzip-maybe');

/**
 * Converts a string to Title Case, using whitespace as the delimiter
 * @param {string} str String to convert.
 * @returns {string} Text converted to title case.
 */
function toTitleCase(str) {
    return str.replace(
      /\w\S*/g,
      function(txt) {
        return txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase();
      }
    );
}

/**
 * Converts text to uppercase snake case.
 * @param {string} str Text to convert.
 * @returns {string} Uppercase snake-case text.
 */
const toUpperSnakeCase = (str) => {
    return str
        .replace(/([a-z])([A-Z])/g, '$1_$2') // Add underscore before capital letters
        .replace(/[^a-zA-Z0-9_]/g, '_') // Replace non-alphanumeric characters with underscore
        .toUpperCase(); // Convert to uppercase
}


/**
 * Removes newline characters \r and/or \n from a string
 * @param {string} string Text to remove newlines from.
 * @returns {string} Text without carriage returns or line feeds.
 */
function stripNewLines(string) {
  return string.replace(/\r|\n/g, '');
}

/**
 * Checks to see if the specified file exists
 * @param {string} filePath Path to check.
 * @returns {Promise<boolean>} Whether the path exists.
 */
async function fileExists(filePath) {
    return fs.existsSync(filePath);
}

/**
 * Reads the file as UTF-8 text. The returned promise wraps a synchronous file read.
 * @param {string} filePath Path to the file.
 * @returns {Promise<string>} File contents.
 */
async function readFile(filePath) {
  return fs.readFileSync(filePath,{ encoding: 'utf8', flag: 'r' });
}

/**
 * Writes UTF-8 data to a file. The returned promise wraps a synchronous file write.
 * @param {string} filePath Path to the file.
 * @param {string} data Text to write.
 * @returns {Promise<void>} Resolves after the write.
 */
async function writeFile(filePath,data) {
  return fs.writeFileSync(filePath,data,{ encoding: 'utf8' });
}

/**
 * Lists files in a directory, optionally filtering by filename suffix.
 * @param {string} directory Directory path.
 * @param {string} [extension] Optional suffix used to filter filenames.
 * @returns {Promise<string[]>} Matching file names (directories are excluded).
 */
async function listFiles(directory,extension) {
  return fs.readdirSync(directory,{withFileTypes: true})
    .filter(item => !item.isDirectory() && (!extension || item.name.endsWith(extension)))
    .map(item => item.name)
}

/**
 * Groups objects by selected properties and sums selected numeric properties.
 * @param {Array<object>} arr Objects to aggregate.
 * @param {string[]} groupKeys Property names used to form groups.
 * @param {string[]} sumKeys Numeric property names to sum.
 * @returns {Array<object>} Aggregated objects.
 */
 function groupAndSum(arr, groupKeys, sumKeys){
  return Object.values(
    arr.reduce((acc,curr)=>{
      const group = groupKeys.map(k => curr[k]).join('-');
      acc[group] = acc[group] || Object.fromEntries(
         groupKeys.map(k => [k, curr[k]]).concat(sumKeys.map(k => [k, 0])));
      sumKeys.forEach(k => acc[group][k] += curr[k]);
      return acc;
    }, {})
  );
}

/**
 * Returns the current unix timestamp in seconds
 * 
 * @returns {number} Current Unix timestamp in seconds.
 */
function unixTimestamp() {
  return Math.floor(Date.now() / 1000)
}

/**
 * Returns the current time in milliseconds since the Unix epoch.
 * @returns {number} Current epoch time in milliseconds.
 */
function getEpochMillis() {
  return Date.now()
}

/**
 * Coverts a unix timestamp to an ISO-8601 date string.
 * 
 * @param {number} timestamp Unix timestamp in seconds.
 * @returns {string} ISO-8601 date string.
 */
function unixTimestampToDate(timestamp) {
  return (new Date(timestamp * 1000)).toISOString()
}



/**
 * Generates a sparkline optionally with labels
 * 
 * labelled sparkline includes a label, min, max and last value
 *
 * last 30 days [1,5] ▁▂▄▆█ 5
 * 
 * unlabled is just that ▁▂▄▆█
 * 
 * Options supported are
 * 
 * {
 * coerceData: true, // coerces the minimum value to zero 
 * }
 * 
 * @param {number[]} data Numeric values to plot.
 * @param {string} [label] Optional label; when provided, the output includes minimum, maximum, and last values.
 * @param {{coerceData?: boolean}} [options] Set `coerceData` to subtract the minimum from each plotted value (default: true).
 * @returns {string} Text sparkline, or an empty/default labeled value when data is empty.
 */
 
function sparkline(data,label,options) {
  if (!Array.isArray(data) || data.length === 0) {
    return label ? `${label} [0,0] 0` : ''
  }

  options = {
    coerceData: true,
    ...options
  }

  // TODO add handling if data is object
  // Assuming data is array
  const minValue = Math.min(...data)
  const maxValue = Math.max(...data)
  const lastValue = data.slice(-1)[0]

  // This is the default behavior
  if ( options.coerceData ) {
    // coerces the minimum value to zero because the mimimum option is only used for range validation, 
    // not display https://github.com/sindresorhus/sparkly/blob/9e33eaff891c41e8fb8c8883f62e9821729a9882/index.js#L15
    // sparkly(open,{minimum:27,maximum:50})
    data = data.map( x=> x- minValue)
  }


  let sparkline
  if (label) {
    sparkline = `${label} [${minValue},${maxValue}] ${sparkly(data)} ${lastValue}`
  } else {
    sparkline = sparkly(data)
  }
  return sparkline
}

/**
 * Given a RESTful url e.g. https://www.example.com/app/#list/44719910/959889147?id=12234&363636=334' 
 * this function will return the resource ID, ignoring the query parameters
 * 
 * @param {string} url URL containing the resource ID.
 * @returns {string} Last path component before the query string.
 */
const getResourceId = (url) => {
  let queryStringStart = url.lastIndexOf('?')
  if (queryStringStart == -1) {
      queryStringStart = url.length
  }
  const lastSlash = url.lastIndexOf('/')
  const id = url.substring(lastSlash+1,queryStringStart) 
  return id
}


/**
 * Reads a Node.js readable stream into a Buffer.
 * @param {NodeJS.ReadableStream} readableStream Stream to read.
 * @returns {Promise<Buffer>} Stream contents.
 */
async function streamToBuffer(readableStream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    readableStream.on("data", (data) => {
       
      chunks.push(data instanceof Buffer ? data : Buffer.from(data));
    });
    readableStream.on("end", () => {
       
      resolve(Buffer.concat(chunks));
    });
    readableStream.on("error", reject);
  });
}

/**
 * Creates a readable stream that decompresses a gzipped file.
 * @param {string} filePath Path to the compressed file.
 * @returns {NodeJS.ReadableStream} Decompressed file stream.
 */
const decompressFile = (filePath) => {
  return fs.createReadStream(filePath).pipe(gunzip());
};

/**
 * Waits for the specified number of milliseconds.
 * @param {number} milliseconds Delay duration.
 * @returns {Promise<void>} Resolves after the delay.
 */
const sleep = async (milliseconds) => {
  return new Promise(resolve => setTimeout(resolve, milliseconds))
}


module.exports = {
  decompressFile,
  getEpochMillis,
  getResourceId,
  fileExists,
  groupAndSum,
  readFile,
  listFiles,
  sleep,
  sparkline,
  streamToBuffer,
  stripNewLines,
  toTitleCase,
  toUpperSnakeCase,
  unixTimestamp,
  unixTimestampToDate,
  writeFile
}
