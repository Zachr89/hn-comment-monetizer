import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: [
    "https://news.ycombinator.com/*",
    "https://www.reddit.com/*",
    "https://old.reddit.com/*"
  ],
  run_at: "document_idle"
}

interface CommentData {
  id: string
  text: string
  url: string
  timestamp: number
  platform: "hn" | "reddit"
  score?: number
  author?: string
}

// Detect if we're on a comment page and extract comment data
function detectComments(): CommentData[] {
  const comments: CommentData[] = []
  const platform = window.location.hostname.includes("ycombinator") ? "hn" : "reddit"

  if (platform === "hn") {
    // HN comment structure
    const commentNodes = document.querySelectorAll(".athing.comtr")
    commentNodes.forEach((node) => {
      const textNode = node.querySelector(".commtext")
      if (!textNode) return

      const text = textNode.textContent?.trim() || ""
      if (text.length < 200) return // Only detect substantial comments

      const id = node.getAttribute("id") || ""
      const scoreNode = node.querySelector(".score")
      const score = scoreNode ? parseInt(scoreNode.textContent || "0") : 0
      
      comments.push({
        id: `hn-${id}`,
        text,
        url: window.location.href,
        timestamp: Date.now(),
        platform: "hn",
        score,
        author: node.querySelector(".hnuser")?.textContent || "unknown"
      })
    })
  } else {
    // Reddit comment structure
    const commentNodes = document.querySelectorAll('[data-test-id="comment"]')
    commentNodes.forEach((node) => {
      const textNode = node.querySelector('[data-testid="comment"] p')
      if (!textNode) return

      const text = textNode.textContent?.trim() || ""
      if (text.length < 200) return

      const id = node.getAttribute("data-comment-id") || node.getAttribute("id") || ""
      const scoreNode = node.querySelector('[id^="vote-arrows"]')
      
      comments.push({
        id: `reddit-${id}`,
        text,
        url: window.location.href,
        timestamp: Date.now(),
        platform: "reddit",
        author: node.querySelector('[data-testid="post_author_link"]')?.textContent || "unknown"
      })
    })
  }

  return comments
}

// Inject "Monetize This" buttons next to comments
function injectMonetizeButtons() {
  const platform = window.location.hostname.includes("ycombinator") ? "hn" : "reddit"
  
  if (platform === "hn") {
    const commentNodes = document.querySelectorAll(".athing.comtr")
    commentNodes.forEach((node) => {
      if (node.querySelector(".monetize-btn")) return // Already injected

      const textNode = node.querySelector(".commtext")
      if (!textNode) return

      const text = textNode.textContent?.trim() || ""
      if (text.length < 200) return

      const navBar = node.querySelector(".navs")
      if (!navBar) return

      const btn = document.createElement("a")
      btn.className = "monetize-btn"
      btn.textContent = "💰 Monetize"
      btn.href = "#"
      btn.style.cssText = "margin-left: 8px; color: #ff6600; font-weight: bold; cursor: pointer;"
      
      btn.addEventListener("click", async (e) => {
        e.preventDefault()
        const commentId = node.getAttribute("id") || ""
        await chrome.runtime.sendMessage({
          type: "MONETIZE_COMMENT",
          data: {
            id: `hn-${commentId}`,
            text,
            url: window.location.href,
            timestamp: Date.now(),
            platform: "hn",
            score: parseInt(node.querySelector(".score")?.textContent || "0"),
            author: node.querySelector(".hnuser")?.textContent || "unknown"
          }
        })
        btn.textContent = "✓ Saved"
        btn.style.color = "#00a000"
      })

      navBar.appendChild(document.createTextNode(" | "))
      navBar.appendChild(btn)
    })
  } else {
    // Similar injection for Reddit
    const commentNodes = document.querySelectorAll('[data-test-id="comment"]')
    commentNodes.forEach((node) => {
      if (node.querySelector(".monetize-btn")) return

      const textNode = node.querySelector('[data-testid="comment"] p')
      if (!textNode) return

      const text = textNode.textContent?.trim() || ""
      if (text.length < 200) return

      const toolbar = node.querySelector('[data-testid="comment-action-bar"]')
      if (!toolbar) return

      const btn = document.createElement("button")
      btn.className = "monetize-btn"
      btn.textContent = "💰 Monetize"
      btn.style.cssText = "margin-left: 8px; background: none; border: 1px solid #ff4500; color: #ff4500; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px;"
      
      btn.addEventListener("click", async (e) => {
        e.preventDefault()
        const commentId = node.getAttribute("data-comment-id") || node.getAttribute("id") || ""
        await chrome.runtime.sendMessage({
          type: "MONETIZE_COMMENT",
          data: {
            id: `reddit-${commentId}`,
            text,
            url: window.location.href,
            timestamp: Date.now(),
            platform: "reddit",
            author: node.querySelector('[data-testid="post_author_link"]')?.textContent || "unknown"
          }
        })
        btn.textContent = "✓ Saved"
        btn.style.color = "#00a000"
        btn.style.borderColor = "#00a000"
      })

      toolbar.appendChild(btn)
    })
  }
}

// Run detection and button injection
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(injectMonetizeButtons, 1000)
  })
} else {
  setTimeout(injectMonetizeButtons, 1000)
}

// Re-inject on dynamic content load
let lastUrl = location.href
new MutationObserver(() => {
  const url = location.href
  if (url !== lastUrl) {
    lastUrl = url
    setTimeout(injectMonetizeButtons, 1000)
  } else {
    injectMonetizeButtons()
  }
}).observe(document.body, { subtree: true, childList: true })
