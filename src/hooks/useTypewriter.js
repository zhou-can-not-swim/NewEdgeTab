import { useState, useEffect, useRef } from 'react';

/**
 * 打字机效果 Hook（正向打出 → 停顿 → 反向删除 → 停顿 → 循环）
 * @param {string} text       - 要显示的完整文本
 * @param {object} [opts]
 * @param {number} [opts.speed=80]     - 打字/删除速度（毫秒/字）
 * @param {number} [opts.holdEnd=3000] - 打完后的停顿（毫秒）
 * @param {number} [opts.holdStart=2000] - 删完后的停顿（毫秒）
 * @returns {{ displayedText: string, phase: string }}
 *   phase: 'typing' | 'holdingEnd' | 'deleting' | 'holdingStart' | 'idle'
 */
export function useTypewriter(text, { speed = 80, holdEnd = 3000, holdStart = 2000 } = {}) {
  const [displayedText, setDisplayedText] = useState('');
  const [phase, setPhase] = useState('idle');
  const timerRef = useRef(null);

  useEffect(() => {
    // 清除上一轮的定时器
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!text) {
      setDisplayedText('');
      setPhase('idle');
      return;
    }

    let index = 0;
    let direction = 1; // 1 = 正向, -1 = 反向
    let cancelled = false;

    const step = () => {
      if (cancelled) return;

      index += direction;
      setDisplayedText(text.slice(0, index));

      if (direction === 1 && index >= text.length) {
        // 正向打完 → 停顿，再反向
        setPhase('holdingEnd');
        direction = -1;
        timerRef.current = setTimeout(step, holdEnd);
      } else if (direction === -1 && index <= 0) {
        // 反向删完 → 停顿，再正向
        setPhase('holdingStart');
        direction = 1;
        timerRef.current = setTimeout(step, holdStart);
      } else {
        setPhase(direction === 1 ? 'typing' : 'deleting');
        timerRef.current = setTimeout(step, speed);
      }
    };

    setPhase('typing');
    timerRef.current = setTimeout(step, speed);

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [text, speed, holdEnd, holdStart]);

  return { displayedText, phase };
}
