import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import ChristmasCountdown from '../components/ChristmasCountdown'

const MESSAGE_PARAGRAPHS = [
  "Hiii Grace! Or Ayo, if it's Ayo reading this, please make sure you show Grace some grace when she's back. Or never mind, I'll just keep this message on repeat until the right person sees it.",
  "How are you guys doing? It's Christmas, so I thought I'd come around, cause a little mischief and perhaps drop a message.",
  "Thank you guys for having me at Diversay and for being the best bosses, even when I wasn't exactly the best intern. I love you guys (Dr. Ronke included) like carzayyyyy.",
  "Wishing you guys a joy-full Decembizzy and a happy new year in advance. And please, don't forget to invite me to your end-of-year party. I'm craving some good party jollof, and I refuse to miss out.",
  "Take care, and have a lovely day at work!",
  "Abimbola Diya",
]

const SIGNATURE_INDEX = MESSAGE_PARAGRAPHS.length - 1

function getCharDelay(char, isEndOfParagraph, nextIsSignature) {
  if (isEndOfParagraph) {
    return nextIsSignature ? 420 : 320
  }
  if (char === '.' || char === '!' || char === '?') {
    return 200 + Math.random() * 80
  }
  if (char === ',') {
    return 100 + Math.random() * 50
  }
  if (char === ' ') {
    return 20 + Math.random() * 24
  }
  return 14 + Math.random() * 22
}

export default function PostLoginMessagePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const defaultDestination =
    user?.role?.toLowerCase() === 'admin' ? '/dashboard' : '/orders'
  const destination = location.state?.destination || defaultDestination

  const [paragraphIndex, setParagraphIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [isComplete, setIsComplete] = useState(false)
  const [cursorVisible, setCursorVisible] = useState(true)
  const [mounted, setMounted] = useState(false)

  const scrollContainerRef = useRef(null)
  const shouldAutoScrollRef = useRef(true)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 40)
    return () => clearTimeout(t)
  }, [])

  // Live blinking cursor
  useEffect(() => {
    const interval = setInterval(() => {
      setCursorVisible((prev) => !prev)
    }, 520)
    return () => clearInterval(interval)
  }, [])

  // Spaced live typing animation across paragraphs
  useEffect(() => {
    if (isComplete) return

    const currentParagraph = MESSAGE_PARAGRAPHS[paragraphIndex]
    const atParagraphEnd = charIndex >= currentParagraph.length

    if (atParagraphEnd && paragraphIndex >= MESSAGE_PARAGRAPHS.length - 1) {
      setIsComplete(true)
      return
    }

    const lastTypedChar = charIndex > 0 ? currentParagraph[charIndex - 1] : ''
    const delay = getCharDelay(
      lastTypedChar,
      atParagraphEnd,
      paragraphIndex + 1 === SIGNATURE_INDEX
    )

    const timer = setTimeout(() => {
      if (atParagraphEnd) {
        setParagraphIndex((prev) => prev + 1)
        setCharIndex(0)
      } else {
        setCharIndex((prev) => prev + 1)
      }
    }, delay)

    return () => clearTimeout(timer)
  }, [paragraphIndex, charIndex, isComplete])

  // Keep the active line in view as the message grows and scrolls
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el || !shouldAutoScrollRef.current) return
    el.scrollTop = el.scrollHeight
  }, [paragraphIndex, charIndex, isComplete])

  const handleMessageScroll = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    shouldAutoScrollRef.current = distanceFromBottom < 64
  }

  const handleRevealAll = () => {
    shouldAutoScrollRef.current = true
    setParagraphIndex(MESSAGE_PARAGRAPHS.length - 1)
    setCharIndex(MESSAGE_PARAGRAPHS[MESSAGE_PARAGRAPHS.length - 1].length)
    setIsComplete(true)
  }

  const handleContinue = () => {
    navigate(destination, { replace: true })
  }

  const getParagraphVisibleText = (idx) => {
    if (isComplete || idx < paragraphIndex) return MESSAGE_PARAGRAPHS[idx]
    if (idx === paragraphIndex) return MESSAGE_PARAGRAPHS[idx].slice(0, charIndex)
    return ''
  }

  return (
    <div
      className="h-screen w-full bg-white text-zinc-900 overflow-hidden relative flex flex-col-reverse md:flex-row"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <style>{`
        .message-pane-scroll {
          scrollbar-width: thin;
          scrollbar-color: #d4d4d8 transparent;
        }
        .message-pane-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .message-pane-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .message-pane-scroll::-webkit-scrollbar-thumb {
          background-color: #d4d4d8;
          border-radius: 9999px;
        }
        .message-pane-scroll::-webkit-scrollbar-thumb:hover {
          background-color: #a1a1aa;
        }
      `}</style>

      {/* Left-hand side: Countdown above the vector, vector rooted flush to bottom */}
      <div
        className="shrink-0 md:w-[44%] lg:w-[42%] md:h-full flex flex-col items-center justify-end md:justify-between px-4 md:px-6 lg:px-10 md:pt-14 pointer-events-none select-none"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(24px)',
          transition:
            'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Desktop countdown centered directly above the character */}
        <div className="hidden md:flex justify-center w-full">
          <div className="w-full flex justify-center scale-90 lg:scale-95 xl:scale-100 origin-top">
            <ChristmasCountdown />
          </div>
        </div>

        <svg
          width="152"
          height="169"
          viewBox="0 0 152 169"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block w-32 sm:w-40 md:w-64 lg:w-[310px] xl:w-[340px] h-auto self-start md:self-center"
          aria-hidden="true"
        >
          <g clipPath="url(#clip0_143_380)">
            <path
              d="M52.2276 116.483C51.8352 115.436 51.4968 114.092 50.3453 113.571C49.4508 113.166 48.3021 113.324 47.3488 113.416C44.8739 113.654 42.5088 114.209 40.0986 114.772C36.7246 115.562 26.6923 118.861 24.9373 114.357C24.268 112.639 25.1082 110.642 25.8828 109.083C26.6016 107.635 27.4058 106.188 28.2914 104.829C29.9841 102.231 35.566 95.2395 34.5368 92.3473C34.0651 91.0217 31.9925 90.1211 30.7487 89.5616C26.4505 87.629 14.9696 84.3604 13.4177 80.3388C13.0989 79.5126 13.1707 78.6107 13.5664 77.8191C16.3774 72.1959 32.0285 70.6393 34.3234 66.2894C34.7888 65.4072 34.5599 64.3291 34.2476 63.438C32.6446 58.8631 22.9206 48.1711 25.0408 43.9388C25.4745 43.0731 26.2481 42.4771 27.1897 42.1677C32.9273 40.2829 49.325 47.9896 51.5817 43.845C54.1805 39.0725 51.5855 23.0491 57.2984 21.1856C58.376 20.8342 59.5139 21.073 60.4952 21.5642C67.0241 24.8324 70.1287 34.1267 77.1426 36.6757C83.4138 34.2787 87.3844 25.1796 93.2814 21.7816C96.2115 20.0933 98.4756 21.4377 99.6751 24.2441C101.93 29.6527 99.8002 40.1728 103.223 44.7995C105.676 45.264 108.365 44.9396 110.794 44.4737C114.78 43.7088 126.237 39.6544 128.914 43.5373C129.565 44.4813 129.501 45.7145 129.247 46.7704C128.757 48.8085 127.526 50.8753 126.434 52.6698C125.063 54.9231 118.211 64.0898 119.564 66.1573C122.831 71.1515 142.381 73.0437 140.759 80.0548C140.379 81.6988 138.757 82.8781 137.333 83.7217C133.814 85.8058 120.299 89.583 119.455 92.7418C118.935 94.687 121.979 98.9536 123.088 100.658C124.884 103.418 130.075 110.497 129.304 113.707C129.077 114.65 128.484 115.496 127.62 116.009C125.071 117.524 119.348 116.06 116.547 115.397C113.658 114.713 105.855 112.334 103.465 113.754C102.349 114.417 101.947 115.977 101.695 117.133C101.39 118.535 101.293 119.932 101.288 121.36C104.272 123.74 108.142 129.499 110.254 132.644C116.223 141.586 121.222 151.084 125.173 160.995C126.209 163.531 127.445 166.407 128.214 169H126.027H101.614H99.7988H49.535H47.2875H27.5204H25.4243C29.6809 152.893 35.0076 137.143 45.6006 123.678C47.6837 121.031 50.0936 118.948 52.2276 116.483Z"
              fill="#010000"
            />
            <path
              d="M27.5215 169C31.6542 151.685 39.2528 131.979 52.5854 119.166C53.9158 130.282 53.3586 148.21 68.0998 129.703C68.1752 129.607 68.248 129.509 68.3184 129.41C72.0314 133.217 81.3274 133.343 85.3983 129.63C85.4789 129.556 85.557 129.48 85.6325 129.402C87.4445 131.486 92.5728 137.346 95.4348 137.468C101.177 137.714 100.505 127.525 101.016 123.957C109.876 133.883 116.149 145.713 121.565 157.605C123.263 161.333 124.768 165.118 126.028 169H101.616H99.7999H49.5361H47.2886H27.5215Z"
              fill="#F58853"
            />
            <path
              d="M47.2879 169C47.099 161.258 47.2023 153.512 47.5974 145.775C47.7072 143.731 47.7484 141.675 47.9075 139.637C47.9737 138.788 48.4959 137.859 49.5362 138.039C49.7859 138.341 49.8846 138.547 49.8664 138.954C49.4174 148.964 49.5005 158.979 49.5353 169H47.2879Z"
              fill="#010000"
            />
            <path
              d="M99.0429 138.265L100.816 138.419C100.985 140.265 100.996 142.254 101.021 144.114C101.133 152.442 101.503 160.845 101.263 169.173H99.447C99.51 163.109 99.4615 157.044 99.3014 150.982C99.1882 147.235 98.7189 141.846 99.0429 138.265Z"
              fill="#010000"
            />
            <path
              d="M57.956 22.8556C63.7477 24.1384 68.4574 34.0489 73.7857 37.3817C75.083 38.1932 76.7095 38.6606 78.248 38.274C82.4089 37.2284 88.451 28.8284 91.6886 25.6065C92.6199 24.6795 93.8742 23.3791 95.2488 23.1359C95.7288 23.051 96.2393 23.1061 96.6443 23.3801C98.8494 24.8721 98.9939 36.3072 99.3927 39.2251C99.6824 41.3441 100.151 44.933 102.085 46.3114C105.21 48.5389 113.767 45.7551 117.39 44.9022C119.081 44.5041 120.791 44.1892 122.516 43.9584C123.835 43.7918 125.918 43.5423 127.002 44.4386C129.218 46.2707 119.862 58.7701 118.799 60.8999C118.064 62.3729 117.442 64.1006 117.517 65.7519C117.763 71.1715 133.323 73.6977 137.745 77.565C138.211 77.9721 138.953 78.7427 138.988 79.3578C136.981 83.8181 123.897 86.0345 119.406 89.5942C118.262 90.5002 117.461 91.7521 117.455 93.204C117.439 97.1991 123.984 105.373 126.143 109.45C126.711 110.523 127.49 111.937 127.347 113.17C127.294 113.63 127.077 114.025 126.689 114.307C124.318 116.031 111.852 112.068 108.265 111.56C106.323 111.285 103.724 111.076 102.075 112.286C98.7245 114.746 98.9323 126.702 98.391 130.703C98.108 132.795 97.631 134.34 95.8201 135.671C89.949 134.213 82.294 118.015 75.842 120.165C69.4856 122.284 64.8469 133.075 58.2241 135.729C53.1296 131.447 56.8946 118.074 52.8386 113.009C49.1292 108.377 34.3695 115.421 28.6225 114.694C28.1036 114.628 27.351 114.429 27.0446 113.985C25.4301 111.648 32.2874 102.645 33.6659 100.429C34.7682 98.6566 35.9077 96.7798 36.4688 94.7761C36.7542 93.757 36.9025 92.6044 36.4661 91.6051C34.0338 86.0345 18.6789 85.2381 14.9629 79.1363C18.2024 73.8656 30.809 72.8803 35.5877 68.1426C41.1038 62.6739 24.2462 49.029 27.2236 44.4239C28.5451 42.3799 39.4937 45.67 43.0194 46.4242C44.7551 46.8037 46.5249 47.0244 48.3045 47.0835C49.5698 47.1246 51.1879 47.0109 52.1236 46.1482C56.7436 41.8887 53.5678 26.7651 57.956 22.8556Z"
              fill="#F8B2CB"
            />
            <path
              d="M92.6383 63.1372C100.001 61.9405 106.979 66.6903 108.202 73.7308C109.424 80.7712 104.425 87.42 97.0526 88.5595C89.7219 89.6926 82.8124 84.9489 81.597 77.9488C80.3815 70.9486 85.3177 64.327 92.6383 63.1372Z"
              fill="#010000"
            />
            <path
              d="M93.0415 65.177C97.0786 64.8577 99.9454 65.288 102.87 68.1164C105.264 70.4328 105.661 71.8746 106.378 74.9364C103.309 75.3117 100.118 75.8741 96.9601 76.2675C93.7184 76.5223 87.129 76.8522 84.0202 75.5695C82.4205 74.9094 84.6642 70.7739 85.4364 69.7226C87.343 67.1271 89.7713 65.7598 93.0415 65.177Z"
              fill="#F58853"
            />
            <path
              d="M105.764 76.769C105.93 76.8491 105.979 76.9068 106.119 77.0219C106.218 77.4782 106.099 78.3701 105.947 78.8319C102.878 88.1475 90.1075 89.676 84.9287 81.1589C84.3038 80.1604 83.884 78.8204 83.5254 77.7176C87.243 78.265 92.4821 78.8546 96.2309 78.2065L96.248 78.2595C97.5847 82.2777 101.715 84.0382 104.675 80.1288C105.302 79.3 105.256 77.7941 105.764 76.769Z"
              fill="#FEFEFE"
            />
            <path
              d="M57.0977 63.1273C64.4335 61.9956 71.343 66.7537 72.5402 73.7616C73.7374 80.7694 68.7701 87.3801 61.4384 88.5362C54.0886 89.6953 47.1497 84.9345 45.9495 77.9093C44.7495 70.8842 49.7438 64.2618 57.0977 63.1273Z"
              fill="#010000"
            />
            <path
              d="M58.3494 65.0536C63.4934 64.5907 67.6214 67.1541 69.6786 71.6008C70.1365 72.5905 70.4884 73.7277 70.8426 74.7603C67.9361 75.4544 63.6774 76.0682 60.6644 76.2781C59.0817 76.4625 47.5904 77.1885 47.9017 74.7704C48.6251 69.1522 52.5011 65.6651 58.3494 65.0536Z"
              fill="#F58853"
            />
            <path
              d="M69.596 76.9996C69.8888 77.0083 70.1001 77.0414 70.3903 77.0822C70.592 77.4023 70.6604 77.7225 70.5411 78.1102C67.664 87.4646 55.9483 90.1711 49.5649 81.7091C48.7974 80.389 48.4035 79.0732 47.9492 77.6434C51.7365 78.355 56.7277 78.7525 60.6024 78.238C61.2212 80.237 62.3565 82.0638 64.7411 82.3094C65.8191 82.4193 66.898 82.1101 67.7347 81.4514C69.2867 80.2402 69.407 78.726 69.596 76.9996Z"
              fill="#FEFEFE"
            />
            <path
              d="M93.8872 93.0657C94.361 93.1687 94.1887 93.0817 94.5442 93.3934C95.4976 95.3554 89.0165 99.2248 87.5009 99.9235C80.6877 103.065 73.5264 102.809 66.4464 100.652C65.7978 100.356 65.505 100.29 65.2666 99.6665C65.4179 99.3019 65.8535 98.7994 66.1743 98.8031C68.0609 98.867 69.9762 99.7015 71.848 99.9744C78.1087 100.887 84.762 100.069 89.8192 96.1741C91.1737 95.1308 92.3508 93.8696 93.8872 93.0657Z"
              fill="#010000"
            />
            <path
              d="M94.0699 56.1446C95.2365 55.9784 100.025 56.3411 98.4213 58.356C96.0832 58.9676 93.8437 57.5614 91.6913 58.8214C90.5312 59.5006 89.803 60.4415 88.9914 61.4466C88.5108 62.0922 88.3709 62.6837 87.7624 63.3183C87.2406 63.5249 87.4587 63.5099 86.9356 63.4039C85.7559 62.4369 86.3002 61.4166 87.05 60.4501C88.9967 57.941 90.7411 56.6058 94.0699 56.1446Z"
              fill="#010000"
            />
            <path
              d="M93.1717 89.5981C94.1042 89.5407 94.9174 89.5919 95.763 90.0258C96.5939 90.4482 97.2065 91.1786 97.4567 92.0455C97.7377 92.989 97.7418 94.326 97.2031 95.2291C96.9902 95.5863 96.227 95.6083 95.7359 95.6914C94.8872 94.8569 95.9227 93.2791 95.2513 91.9821C94.1796 91.0776 92.3109 92.6559 91.5568 91.4143C91.5154 89.9572 91.8867 89.9885 93.1717 89.5981Z"
              fill="#010000"
            />
            <path
              d="M76.5332 121.951C76.7442 121.938 76.9561 121.942 77.1665 121.963C79.6158 122.193 83.0313 126.235 84.56 127.992C82.477 129.446 80.0984 130.361 77.5149 130.484C74.07 130.428 72.3305 129.65 69.4746 127.937C71.9838 125.791 72.9836 123.581 76.5332 121.951Z"
              fill="#F8B2CB"
            />
            <path
              d="M58.4256 56.1464C59.5753 55.9767 64.041 56.3786 62.8039 58.2632C61.6146 58.7808 59.0594 58.1482 57.5671 58.3779C55.5375 58.6902 54.6126 59.6745 53.4498 61.1368C53.0059 61.8539 52.1395 63.7382 51.127 63.3788C50.286 62.313 51.4035 60.3312 52.1558 59.4451C53.8946 57.3971 55.7187 56.4716 58.4256 56.1464Z"
              fill="#010000"
            />
          </g>
          <defs>
            <clipPath id="clip0_143_380">
              <rect width="151.425" height="169" fill="white" />
            </clipPath>
          </defs>
        </svg>
        </div>

        {/* Right-hand side: Independently scrollable live message column */}
        <div
          ref={scrollContainerRef}
          onScroll={handleMessageScroll}
          className="message-pane-scroll flex-1 min-h-0 overflow-y-auto px-6 sm:px-10 md:px-8 lg:px-14"
        >
          <div
            className="min-h-full w-full max-w-2xl flex flex-col pt-10 pb-10 md:pt-14 md:pb-14"
            style={{
              opacity: mounted ? 1 : 0,
              transition: 'opacity 550ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Mobile countdown at top of message column */}
            <div className="flex md:hidden justify-center mb-8">
              <div className="w-full flex justify-center scale-95 origin-center">
                <ChristmasCountdown />
              </div>
            </div>

            <div className="my-auto w-full">
              <div className="space-y-4 text-[15px] sm:text-base md:text-[17px] lg:text-[18px] leading-[1.65] tracking-[-0.01em]">
                {MESSAGE_PARAGRAPHS.map((_, idx) => {
                  if (!isComplete && idx > paragraphIndex) return null
                  const text = getParagraphVisibleText(idx)
                  const isActiveCursor = !isComplete && idx === paragraphIndex
                  const isSignature = idx === SIGNATURE_INDEX

                  return (
                    <p
                      key={idx}
                      className={
                        isSignature
                          ? 'font-bold pt-1 text-zinc-950'
                          : 'font-normal text-zinc-800'
                      }
                    >
                      {text}
                      {isActiveCursor && (
                        <span
                          aria-hidden="true"
                          className="relative inline-block w-0 h-[1.1em] align-middle"
                        >
                          <span
                            className="absolute left-[2px] top-0 w-[2px] h-full rounded-full bg-zinc-900"
                            style={{
                              opacity: cursorVisible ? 1 : 0,
                              transition: 'opacity 90ms ease',
                            }}
                          />
                        </span>
                      )}
                    </p>
                  )
                })}
              </div>

              {/* Action row below message */}
              <div className="mt-7 flex items-center gap-4 min-h-[44px]">
                {isComplete ? (
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-all duration-200 animate-fadeIn"
                  >
                    <span>Continue to portal</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRevealAll}
                    className="text-xs font-medium text-zinc-400 hover:text-zinc-700 transition-colors"
                  >
                    Show full message
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
}
