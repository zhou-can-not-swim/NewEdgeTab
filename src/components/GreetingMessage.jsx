import { useState, useEffect } from 'react';
import { useTypewriter } from '../hooks/useTypewriter';

/** 每日一言 API */
const HITOKOTO_API = 'https://v1.hitokoto.cn/';
/** API 请求失败时的默认问候语 */
const DEFAULT_GREETING = '你好，今天想做什么？';

export default function GreetingMessage() {
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(false);

  // 请求每日一言
  useEffect(() => {
    let cancelled = false;

    const fetchQuote = async () => {
      try {
        const res = await fetch(HITOKOTO_API);
        if (!res.ok) throw new Error('API 请求失败');
        const data = await res.json();
        if (!cancelled) {
          setQuote(data.hitokoto || DEFAULT_GREETING);
        }
      } catch (e) {
        console.warn('获取每日一言失败:', e);
        if (!cancelled) setError(true);
      }
    };

    fetchQuote();
    return () => { cancelled = true; };
  }, []);

  const finalText = quote ?? (error ? DEFAULT_GREETING : '');

  const { displayedText, phase } = useTypewriter(finalText, {
    speed: 80,
    holdEnd: 3000,    // 打完停顿 3 秒
    holdStart: 2000,  // 删完停顿 2 秒
  });

  // 首次加载中，只占位防止布局跳动
  if (!quote && !error) {
    return <div className="greeting">&nbsp;</div>;
  }

  return (
    <div className="greeting">
      {displayedText}
      {phase !== 'idle' && <span className="typewriter-cursor">|</span>}
    </div>
  );
}
