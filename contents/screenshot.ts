import type { PlasmoCSConfig } from "plasmo"

// Add type declaration for the custom window property
declare global {
  interface Window {
    hasScreenCapturePage?: boolean
  }
}

export const config: PlasmoCSConfig = {
  // matches: ["<all_urls>"],
  matches: ["https://item.taobao.com/*", "https://detail.tmall.com/*", "https://haohuo.jinritemai.com/*", "https://item.jd.com/*"],
  // world: "MAIN",
  run_at: "document_end"
}

window.addEventListener("load", () => {
  console.log('Content script loaded on:', window.location.href);
  console.log(1111111111111111)
  if (window.location.hostname === "haohuo.jinritemai.com") {
    setTimeout(() => {
      const titleElement = document.querySelector(".title-info__text");
      if (titleElement) {
        document.title = titleElement.textContent || "抖音商品详情页";
      }
    }, 1000);
  }

  // 直接集成 FullCap 的滚动截图逻辑
  const CAPTURE_DELAY = 501 // 增加延迟时间，确保页面完全加载

  function onMessage(data, sender, callback) {
    console.log('Content script received message:', data);
    if (data.msg === "scrollPage") {
      console.log('Starting scrollPage process');
      getPositions(callback);
      return true;
    } else if (data.msg == "logMessage") {
      console.log("[POPUP LOG]", data.data);
    } else {
      console.error("Unknown message received from background: " + data.msg);
    }
  }

  if (!window.hasScreenCapturePage) {
    window.hasScreenCapturePage = true;
    chrome.runtime.onMessage.addListener(onMessage);
  }

  function max(nums) {
    return Math.max.apply(
      Math,
      nums.filter(function (x) {
        return x;
      })
    );
  }

  async function getPositions(callback) {
    console.log('getPositions called');
    async function prepareContainer() {
      const host = window.location.hostname;
      if (host === "item.taobao.com" || host === "detail.tmall.com") {
        const outerContainer = document.createElement("div");
        outerContainer.style.maxWidth = "2100px";
        outerContainer.style.margin = "0 auto";
        outerContainer.style.width = "100%";

        const descContainer = document.querySelector("#content .descV8-container");
        if (descContainer) {
          const richtext = descContainer.querySelector(".descV8-richtext") as HTMLElement;
          if(richtext){
            richtext.style.display = "grid";
            richtext.style.gridTemplateColumns = "repeat(3, 1fr)";
            outerContainer.appendChild(richtext);
          } else {
            const singleImageElements = Array.from(descContainer.querySelectorAll(".descV8-singleImage")).slice(0, -1);
            if (singleImageElements.length > 0) {
              const elementsPerColumn = Math.ceil(singleImageElements.length / 3);
              const container = document.createElement("div");
              container.style.display = "grid";
              container.style.gridTemplateColumns = "repeat(3, 1fr)";
              // 创建3列并分配元素
              [0, 1, 2].forEach(columnIndex => {
                const column = document.createElement("div");
                const startIndex = columnIndex * elementsPerColumn;
                const endIndex = Math.min(startIndex + elementsPerColumn, singleImageElements.length);
                
                singleImageElements.slice(startIndex, endIndex).forEach(element => {
                  column.appendChild(element);
                });
                
                container.appendChild(column);
              })
              outerContainer.appendChild(container);
            }
          }
        }
        
        document.body.appendChild(outerContainer);
        
        // 隐藏其他 div
        const divs = document.querySelectorAll("body > div");
        divs.forEach((div) => {
          if (div !== outerContainer) {
            (div as HTMLElement).style.display = "none";
          }
        })
      } else if (host === "haohuo.jinritemai.com") {
        const parentContainer = document.querySelector(".product-big-img-list");

        if (parentContainer) {
          // 创建外层容器，最大宽度1280
          const outerContainer = document.createElement("div");
          outerContainer.style.maxWidth = "2100px";
          outerContainer.style.margin = "0 auto";
          outerContainer.style.width = "100%";
          
          (parentContainer as HTMLElement).style.width = "100%";
          (parentContainer as HTMLElement).style.display = "grid";
          (parentContainer as HTMLElement).style.gridTemplateColumns = "repeat(3, 1fr)";
          
          // 将parentContainer放入外层容器
          outerContainer.appendChild(parentContainer);
          document.body.appendChild(outerContainer);
        }
        if(document.querySelector("#root")){
          (document.querySelector("#root") as HTMLElement).style.display = "none";
        }
      } else if (host === "item.jd.com") {
        const detailContent = document.querySelector('#J-detail-content');
        detailContent.scrollIntoView();
        // if (detailContent) {
        //   const rect = detailContent.getBoundingClientRect();
        //   const scrollTop = window.scrollY + rect.top;
        //   window.scrollTo(0, scrollTop);
        // }
        await new Promise(resolve => setTimeout(resolve, 2000));
        const ssdModuleWrap = detailContent?.querySelector('.ssd-module-wrap');
        
        const imagesContainer = document.createElement("div");
        imagesContainer.id = "images-container";
        imagesContainer.style.width = "100%";
        
        if (ssdModuleWrap) {
          // 如果有 .ssd-module-wrap，使用原来的逻辑
          imagesContainer.className = "ssd-module-wrap";
          imagesContainer.style.display = "flex";
          imagesContainer.style.flexWrap = "wrap";

          const allImages = document.querySelectorAll(
            ".ssd-module-wrap .ssd-module"
          );

          allImages.forEach((img) => {
            const currentWidth = parseFloat(getComputedStyle(img).width);
            const currentHeight = parseFloat(getComputedStyle(img).height);

            // 如果获取到的宽高有效（即不是 NaN 或 0）
            if (
              !isNaN(currentWidth) &&
              currentWidth > 0 &&
              !isNaN(currentHeight) &&
              currentHeight > 0
            ) {
                      // 将宽度和高度都缩小一半
            (img as HTMLElement).style.width = Math.floor(currentWidth / 2) + "px";
            (img as HTMLElement).style.height = Math.floor(currentHeight / 2) + "px";
            }
            imagesContainer.appendChild(img);
          });
        } else {
          // 如果没有 .ssd-module-wrap，抓取所有 img 标签并排成三列
          imagesContainer.style.display = "grid";
          imagesContainer.style.gridTemplateColumns = "repeat(3, 1fr)";

          const allImages = detailContent?.querySelectorAll("img") || [];
          
          allImages.forEach((img) => {
            // 只处理有实际内容的图片
            if (img.naturalWidth > 0 && img.naturalHeight > 300) {
              // 设置图片样式以适配容器宽度
              (img as HTMLElement).style.width = "100%";
              (img as HTMLElement).style.height = "auto";
              (img as HTMLElement).style.maxWidth = "100%";
              imagesContainer.appendChild(img);
            }
          });
        }

        // 创建外层容器，最大宽度1280
        const outerContainer = document.createElement("div");
        outerContainer.style.maxWidth = "2100px";
        outerContainer.style.margin = "0 auto";
        outerContainer.style.width = "100%";
        
        // 将imagesContainer放入外层容器
        outerContainer.appendChild(imagesContainer);
        document.body.appendChild(outerContainer);

        const divs = document.querySelectorAll("body > div");
        divs.forEach((div) => {
          if (div.id !== "images-container" && div !== outerContainer) {
            (div as HTMLElement).style.display = "none";
          }
        });
      }
    }
    await prepareContainer();

    const body = document.body,
      originalBodyOverflowYStyle = body ? body.style.overflowY : "",
      originalX = window.scrollX,
      originalY = window.scrollY,
      originalOverflowStyle = document.documentElement.style.overflow;

    // try to make pages with bad scrolling work, e.g., ones with
    // `body { overflow-y: scroll; }` can break `window.scrollTo`
    if (body) {
      body.style.overflowY = "visible";
    }

    let widths = [
        document.documentElement.clientWidth,
        body ? body.scrollWidth : 0,
        document.documentElement.scrollWidth,
        body ? body.offsetWidth : 0,
        document.documentElement.offsetWidth,
      ],
      heights = [
        document.documentElement.clientHeight,
        body ? body.scrollHeight : 0,
        document.documentElement.scrollHeight,
        body ? body.offsetHeight : 0,
        document.documentElement.offsetHeight,
        // (Array.prototype.slice.call(document.getElementsByTagName('*'), 0)
        //  .reduce(function(val, elt) {
        //      var h = elt.offsetHeight; return h > val ? h : val;
        //  }, 0))
      ],
      fullWidth = max(widths),
      fullHeight = max(heights),
      windowWidth = window.innerWidth,
      windowHeight = window.innerHeight,
      arrangements = [],
      // pad the vertical scrolling to try to deal with
      // sticky headers, 250 is an arbitrary size
      scrollPad = 200,
      yDelta = windowHeight - (windowHeight > scrollPad ? scrollPad : 0),
      xDelta = windowWidth,
      yPos = fullHeight - windowHeight,
      xPos,
      numArrangements;

    // During zooming, there can be weird off-by-1 types of things...
    if (fullWidth <= xDelta + 1) {
      fullWidth = xDelta;
    }

    // Disable all scrollbars. We'll restore the scrollbar state when we're done
    // taking the screenshots.
    document.documentElement.style.overflow = "hidden";

    while (yPos > -yDelta) {
      xPos = 0;

      while (xPos < fullWidth) {
        arrangements.push([xPos, yPos]);
        xPos += xDelta;
      }

      yPos -= yDelta;
    }

    /** */
    console.log("fullHeight", fullHeight, "fullWidth", fullWidth);
    console.log("windowWidth", windowWidth, "windowHeight", windowHeight);
    console.log("xDelta", xDelta, "yDelta", yDelta);

    const arText = [];
    arrangements.forEach(function (x) {
      arText.push("[" + x.join(",") + "]");
    });
    console.log("arrangements", arText.join(", "));
    /**/

    numArrangements = arrangements.length;
    console.log('Starting processArrangements with', numArrangements, 'arrangements');

    function cleanUp() {
      console.log('Cleaning up...');
      document.documentElement.style.overflow = originalOverflowStyle;

      if (body) {
        body.style.overflowY = originalBodyOverflowYStyle;
      }

      window.scrollTo(originalX, originalY);
    }

    (function processArrangements() {
      if (!arrangements.length) {
        console.log('All arrangements processed, calling callback');
        cleanUp();
        window.location.reload();

        if (callback) {
          callback();
        }

        return;
      }

      const next = arrangements.shift(),
        x = next[0],
        y = next[1];

      window.scrollTo(x, y);

      const data = {
        msg: "capture",
        x: window.scrollX,
        y: window.scrollY,
        complete: (numArrangements - arrangements.length) / numArrangements,
        windowWidth: windowWidth,
        totalWidth: fullWidth,
        totalHeight: fullHeight,
        devicePixelRatio: window.devicePixelRatio,
      };

      console.log('Processing arrangement:', data.complete * 100 + '%', 'Remaining:', arrangements.length);

      // Need to wait for things to settle
      window.setTimeout(function () {
        // In case the below callback never returns, cleanup
        const cleanUpTimeout = window.setTimeout(() => {
          console.error('Capture timeout for arrangement:', data);
          cleanUp();
        }, 3000); // 3 second timeout

        chrome.runtime.sendMessage(data, function (captured) {
          window.clearTimeout(cleanUpTimeout);

          if (captured) {
            console.log('Capture successful for arrangement:', data.complete * 100 + '%');
            // Move on to capture next arrangement.
            processArrangements();
          } else {
            // If there's an error in popup.js, the response value can be
            // undefined, so cleanup
            console.error('Capture failed for arrangement:', data);
            cleanUp();
          }
        });
      }, CAPTURE_DELAY);
    })();
  }
})