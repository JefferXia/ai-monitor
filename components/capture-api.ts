// CaptureAPI TypeScript implementation
const MAX_PRIMARY_DIMENSION = 5000 * 2
const MAX_SECONDARY_DIMENSION = 2000 * 2
const MAX_AREA = MAX_PRIMARY_DIMENSION * MAX_SECONDARY_DIMENSION

const matches = ["http://*/*", "https://*/*", "ftp://*/*", "file://*/*"]
const noMatches = [/^https?:\/\/chrome.google.com\/.*$/]

interface CaptureData {
  msg: string
  x: number
  y: number
  complete: number
  windowWidth: number
  totalWidth: number
  totalHeight: number
  devicePixelRatio: number
  image?: {
    width: number
    height: number
  }
}

interface Screenshot {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  index: number
  left: number
  right: number
  top: number
  bottom: number
}

function isValidUrl(url: string): boolean {
  // couldn't find a better way to tell if executeScript
  // wouldn't work -- so just testing against known urls
  // for now...
  for (let i = noMatches.length - 1; i >= 0; i--) {
    if (noMatches[i].test(url)) {
      return false
    }
  }
  for (let i = matches.length - 1; i >= 0; i--) {
    const r = new RegExp("^" + matches[i].replace(/\*/g, ".*") + "$")
    if (r.test(url)) {
      return true
    }
  }
  return false
}

function initiateCapture(tab: chrome.tabs.Tab, callback: () => void): void {
  console.log('Initiating capture for tab:', tab.id);
  chrome.tabs.sendMessage(tab.id!, { msg: "scrollPage" }, function (response) {
    console.log('Received response from content script:', response);
    // We're done taking snapshots of all parts of the window. Display
    // the resulting full screenshot images in a new browser tab.
    callback()
  })
}

function capture(
  data: CaptureData,
  screenshots: Screenshot[],
  sendResponse: (response: any) => void,
  splitnotifier?: () => void
): void {
  console.log('Starting capture for position:', data.x, data.y);
  chrome.tabs.captureVisibleTab(null, { format: "jpeg" }, function (dataURI) {
    if (!dataURI) {
      console.error('Failed to capture visible tab - no dataURI returned');
      sendResponse(false);
      return;
    }
    
    console.log('Captured image, dataURI length:', dataURI.length);
    const image = new Image()

    image.onload = function () {
      console.log('Image loaded, dimensions:', image.width, 'x', image.height);
      data.image = { width: image.width / data.devicePixelRatio, height: image.height / data.devicePixelRatio }

      // given device mode emulation or zooming, we may end up with
      // a different sized image than expected, so let's adjust to
      // match it!
      // if (data.windowWidth !== image.width) {
      //   const scale = image.width / data.windowWidth
      //   data.x *= scale
      //   data.y *= scale
      //   data.totalWidth *= scale
      //   data.totalHeight *= scale
      //   console.log('Adjusted scale:', scale);
      // }

      // lazy initialization of screenshot canvases (since we need to wait
      // for actual image size)
      if (!screenshots.length) {
        Array.prototype.push.apply(
          screenshots,
          _initScreenshots(data.totalWidth, data.totalHeight)
        )
        console.log('Initialized screenshots:', screenshots.length);
        if (screenshots.length > 1) {
          if (splitnotifier) {
            splitnotifier()
          }
          // Note: Removed DOM manipulation since this is a utility function
          // $("screenshot-count").innerText = screenshots.length;
        }
      }

      // draw it on matching screenshot canvases
      const matchingScreenshots = _filterScreenshots(
        data.x,
        data.y,
        image.width / data.devicePixelRatio,
        image.height / data.devicePixelRatio,
        screenshots
      );
      console.log('Matching screenshots for this capture:', matchingScreenshots.length);
      
      matchingScreenshots.forEach(function (screenshot) {
        screenshot.ctx.drawImage(
          image,
          data.x - screenshot.left,
          data.y - screenshot.top,
          data.image.width,
          data.image.height
        )
      })

      // send back log data for debugging (but keep it truthy to
      // indicate success)
      console.log('Capture completed successfully');
      sendResponse(JSON.stringify(data, null, 4) || true)
    }

    image.onerror = function() {
      console.error('Failed to load captured image');
      sendResponse(false);
    }

    image.src = dataURI
  })
}

function _initScreenshots(totalWidth: number, totalHeight: number): Screenshot[] {
  // Create and return an array of screenshot objects based
  // on the `totalWidth` and `totalHeight` of the final image.
  // We have to account for multiple canvases if too large,
  // because Chrome won't generate an image otherwise.
  //
  const badSize =
    totalHeight > MAX_PRIMARY_DIMENSION ||
    totalWidth > MAX_PRIMARY_DIMENSION ||
    totalHeight * totalWidth > MAX_AREA

  const biggerWidth = totalWidth > totalHeight

  const maxWidth = !badSize
    ? totalWidth
    : biggerWidth
    ? MAX_PRIMARY_DIMENSION
    : MAX_SECONDARY_DIMENSION

  const maxHeight = !badSize
    ? totalHeight
    : biggerWidth
    ? MAX_SECONDARY_DIMENSION
    : MAX_PRIMARY_DIMENSION

  const numCols = Math.ceil(totalWidth / maxWidth)
  const numRows = Math.ceil(totalHeight / maxHeight)
  let canvas: HTMLCanvasElement, left: number, top: number
  let canvasIndex = 0
  const result: Screenshot[] = []

  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      canvas = document.createElement("canvas")
      canvas.width =
        col == numCols - 1 ? totalWidth % maxWidth || maxWidth : maxWidth
      canvas.height =
        row == numRows - 1 ? totalHeight % maxHeight || maxHeight : maxHeight
      left = col * maxWidth
      top = row * maxHeight

      const ctx = canvas.getContext("2d")
      if (!ctx) continue

      result.push({
        canvas: canvas,
        ctx: ctx,
        index: canvasIndex,
        left: left,
        right: left + canvas.width,
        top: top,
        bottom: top + canvas.height,
      })

      canvasIndex++
    }
  }

  return result
}

function _filterScreenshots(
  imgLeft: number,
  imgTop: number,
  imgWidth: number,
  imgHeight: number,
  screenshots: Screenshot[]
): Screenshot[] {
  // Filter down the screenshots to ones that match the location
  // of the given image.
  //
  const imgRight = imgLeft + imgWidth
  const imgBottom = imgTop + imgHeight

  return screenshots.filter(function (screenshot) {
    return (
      imgLeft < screenshot.right &&
      imgRight > screenshot.left &&
      imgTop < screenshot.bottom &&
      imgBottom > screenshot.top
    )
  })
}

function getBlobs(screenshots: Screenshot[]): Blob[] {
  return screenshots.map(function (screenshot) {
    //   const dataURI = screenshot.canvas.toDataURL();
    const dataURI = screenshot.canvas.toDataURL("image/jpeg", 1.0)

    // convert base64 to raw binary data held in a string
    // doesn't handle URLEncoded DataURIs
    const byteString = atob(dataURI.split(",")[1])

    // separate out the mime component
    const mimeString = dataURI.split(",")[0].split(":")[1].split(";")[0]

    // write the bytes of the string to an ArrayBuffer
    const ab = new ArrayBuffer(byteString.length)
    const ia = new Uint8Array(ab)

    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i)
    }

    // create a blob for writing to a file
    return new Blob([ab], { type: mimeString })
  })
}

function saveBlob(
  blob: Blob,
  filename: string,
  index: number,
  callback: (filename: string) => void,
  errback: (error: any) => void
): void {
  filename = _addFilenameSuffix(filename, index)

  function onwriteend() {
    // open the file that now contains the blob - calling
    // `openPage` again if we had to split up the image
    callback(
      "filesystem:chrome-extension://" +
        chrome.i18n.getMessage("@@extension_id") +
        "/temporary/" +
        filename
    )
  }

  // come up with file-system size with a little buffer
  const size = blob.size + 1024 / 2

  // create a blob for writing to a file
  const reqFileSystem =
    (window as any).requestFileSystem || (window as any).webkitRequestFileSystem

  reqFileSystem(
    (window as any).TEMPORARY,
    size,
    function (fs: any) {
      fs.root.getFile(
        filename,
        { create: true },
        function (fileEntry: any) {
          fileEntry.createWriter(function (fileWriter: any) {
            fileWriter.onwriteend = onwriteend
            fileWriter.write(blob)
          }, errback) // TODO - standardize error callbacks?
        },
        errback
      )
    },
    errback
  )
}

function _addFilenameSuffix(filename: string, index: number): string {
  if (!index) return filename
  const sp = filename.split(".")
  const ext = sp.pop()
  return sp.join(".") + "-" + (index + 1) + "." + ext
}

export function captureToBlobs(
  tab: chrome.tabs.Tab,
  callback?: (blobs: Blob[]) => void,
  errback?: (error: any) => void,
  progress?: (complete: number) => void,
  splitnotifier?: () => void
): void {
  let loaded = false
  let screenshots: Screenshot[] = []
  let timedOut = false
  const timeout = 3000
  const noop = function () {}

  callback = callback || noop
  errback = errback || noop
  progress = progress || noop

  if (!isValidUrl(tab.url!)) {
    errback("invalid url") // TODO errors
    return
  }

  // Create a message listener function
  const messageListener = function (
    request: CaptureData,
    sender,
    sendResponse
  ) {
    if (request.msg === "capture") {
      console.log('Received capture message:', request.complete * 100 + '%');
      progress(request.complete)
      capture(request, screenshots, sendResponse, splitnotifier)

      // https://developer.chrome.com/extensions/messaging#simple
      //
      // If you want to asynchronously use sendResponse, add return true;
      // to the onMessage event handler.
      //
      return true
    } else {
      console.error(
        "Unknown message received from content script: " + request.msg
      )
      errback("internal error")
      return false
    }
  }

  // Remove any existing listeners and add the new one
  chrome.runtime.onMessage.removeListener(messageListener)
  chrome.runtime.onMessage.addListener(messageListener)

  // 直接使用 chrome.scripting.executeScript 注入脚本
  loaded = true
  progress(0)

  initiateCapture(tab, function () {
    console.log("initiateCapture callback")
    // Remove the listener when done
    chrome.runtime.onMessage.removeListener(messageListener)
    callback!(getBlobs(screenshots))
  })

  window.setTimeout(function () {
    if (!loaded) {
      timedOut = true
      console.log("script injection timeout")
      // Remove the listener on timeout
      chrome.runtime.onMessage.removeListener(messageListener)
      errback("execute timeout")
    }
  }, timeout)
}

export function captureToFiles(
  tab: chrome.tabs.Tab,
  filename: string,
  callback: (filenames: string[]) => void,
  errback: (error: any) => void,
  progress?: (complete: number) => void,
  splitnotifier?: () => void
): void {
  captureToBlobs(
    tab,
    function (blobs) {
      let i = 0
      let filenames: string[] = []

      ;(function doNext() {
        saveBlob(
          blobs[i],
          filename,
          i,
          function (filename) {
            i++
            filenames.push(filename)
            i >= blobs.length ? callback(filenames) : doNext()
          },
          errback
        )
      })()
    },
    errback,
    progress,
    splitnotifier
  )
}

// Export the CaptureAPI object for backward compatibility
export const CaptureAPI = {
  captureToBlobs: captureToBlobs,
  captureToFiles: captureToFiles,
} 