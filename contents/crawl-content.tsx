import type { PlasmoCSConfig } from "plasmo"

import { useMessage } from "@plasmohq/messaging/hook"

export const config: PlasmoCSConfig = {
  all_frames: true,
  matches: ["https://www.plasmo.com/*"]
}

const parseComments = (containerSelector = '.comments--vF6z0') => {
  const container = document.querySelector(containerSelector);
  if (!container) return [];

  return Array.from(container.querySelectorAll('.comment--pt6M8')).map(commentDiv => {
    const name = commentDiv.querySelector('.name--qh9rl')?.textContent?.replace(/：$/, '') || '';
    const msg = commentDiv.querySelector('.msg--pBG0_')?.textContent || '';
    return { name, msg };
  });
}

const QueryTextAnywhere = () => {
  const { data } = useMessage<string, string>(async (req, res) => {
    console.log('req', JSON.stringify(req))
    if(req.name === 'query-comments') {
      const comments = parseComments()
      res.send(JSON.stringify(comments))
    } else if(req.name === 'query-daren') {

    }
    
  })
  // return (
  //   <div
  //     style={{
  //       padding: 8,
  //       background: "#333",
  //       color: "red"
  //     }}>
  //     Querying Selector for: {data}
  //   </div>
  // )
}

export default QueryTextAnywhere