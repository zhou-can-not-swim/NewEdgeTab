import { useState, useEffect } from 'react';
import {
  App as AntApp,
  Input,
  ConfigProvider,
  theme,
  Tooltip,
  Switch
} from 'antd';
import { SearchOutlined, EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons';
import GreetingMessage from './components/GreetingMessage';
import './App.css';

function AppContent() {
  const { message } = AntApp.useApp();
  const [time, setTime] = useState('');
  const [search, setSearch] = useState('');
  const [bookmarkFolders, setBookmarkFolders] = useState([]);
  const [otherBookmarks, setOtherBookmarks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [bgImage, setBgImage] = useState('');
  const [modeText,setModeText]=useState("");
  // 记住上次选择的搜索引擎
  const [engine, setEngine] = useState(() => {
    return localStorage.getItem('edgetab_engine') || 'bing';
  });

  // 无痕模式开关（持久化到 localStorage）
  const [incognitoMode, setIncognitoMode] = useState(() => {
    return localStorage.getItem('edgetab_incognito') === '1';
  });

  // 搜索引擎列表
  const searchEngines = [
    { key: 'google',  name: 'Google', url: 'https://www.google.com/search?q=',  color: '#4285F4' },
    { key: 'bing',    name: 'Bing',   url: 'https://www.bing.com/search?q=',    color: '#008373' },
    { key: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', color: '#DE5833' },
    { key: 'yandex',   name: 'Yandex',   url: 'https://yandex.com/search?text=',  color: '#ec0808a9' },
  ];

  // 更新时钟
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setTime(`${hours}:${minutes}`);
    };
    updateClock();
    if (localStorage.getItem('edgetab_incognito')!=null || localStorage.getItem('edgetab_incognito')!="") {
      setModeText(localStorage.getItem('edgetab_incognito') === '1'? "无痕模式":"有痕模式")
    }

    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // 加载 Bing 每日背景（和 Edge 新标签页同一张）
  useEffect(() => {
    const loadBg = async () => {
      try {
        // 优先通过扩展后台请求（绕过 CORS）
        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
          chrome.runtime.sendMessage({ type: 'fetchBingBg' }, (response) => {
            if (chrome.runtime.lastError) {
              console.warn('后台通信失败:', chrome.runtime.lastError);
              return;
            }
            if (response?.success && response.data?.images?.[0]?.url) {
              setBgImage(`https://www.bing.com${response.data.images[0].url}`);
            }
          });
        } else {
          // 非扩展环境直接请求
          const BING = 'https://www.bing.com';
          const res = await fetch(`${BING}/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN`);
          const data = await res.json();
          if (data.images?.[0]?.url) {
            setBgImage(`${BING}${data.images[0].url}`);
          }
        }
      } catch (e) {
        console.warn('无法获取 Bing 每日壁纸:', e);
      }
    };
    loadBg();
  }, []);

  // 切换搜索引擎并记住
  const switchEngine = (key) => {
    setEngine(key);
    localStorage.setItem('edgetab_engine', key);
  };

  // 读取浏览器收藏夹栏
  useEffect(() => {
    try {
      if (typeof chrome !== 'undefined' && chrome.bookmarks) {
        chrome.bookmarks.getTree((bookmarkTreeNodes) => {
          if (chrome.runtime.lastError) {
            console.warn('读取书签出错:', chrome.runtime.lastError);
            setLoaded(true);
            return;
          }
          processBookmarks(bookmarkTreeNodes);
        });
      } else {
        console.log('chrome.bookmarks API 不可用（非扩展环境）');
        setLoaded(true);
      }
    } catch (e) {
      console.warn('无法访问 chrome.bookmarks API:', e);
      setLoaded(true);
    }
  }, []);

  // 处理书签数据
  const processBookmarks = (tree) => {
    const root = tree[0];

    // 在 Chrome/Edge 书签结构中：
    // root.children[0] = "收藏夹栏" (Bookmarks Bar)
    // root.children[1] = "其他收藏夹" (Other Bookmarks)
    const bookmarksBar = root.children?.find(
      child =>
        child.title === "收藏夹栏" ||
        child.title === "Bookmarks Bar" ||
        child.title === "书签栏" ||
        child.id === "1"
    ) || root.children?.[0];

    if (!bookmarksBar?.children) {
      setLoaded(true);
      return;
    }

    const folders = [];
    const others = [];

    bookmarksBar.children.forEach(child => {
      if (child.children && child.children.length > 0) {
        // 这是一个文件夹，提取其中的链接
        const links = child.children
          .filter(item => item.url) // 只保留有 url 的（过滤掉文件夹内的子文件夹）
          .map(item => ({
            title: item.title || item.url,
            url: item.url
          }));

        if (links.length > 0) {
          folders.push({
            title: child.title,
            links
          });
        }
      } else if (child.url) {
        // 根目录下的直接链接 → 放到"其他"
        others.push({
          title: child.title || child.url,
          url: child.url
        });
      }
    });

    setBookmarkFolders(folders);
    setOtherBookmarks(others);
    setLoaded(true);
  };

  // 处理搜索（打开方式跟随无痕开关）
  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      const target = searchEngines.find(s => s.key === engine);
      openUrl(`${target.url}${encodeURIComponent(search)}`);
    }
  };

  // 打开链接：无痕模式 → 无痕窗口；正常模式 → 普通新标签
  const openUrl = (url) => {
    if (incognitoMode && typeof chrome !== 'undefined' && chrome.windows?.create) {
      chrome.windows.create({ url, incognito: true });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  // 收藏夹链接点击
  const handleBookmarkClick = (e, url) => {
    e.preventDefault();
    openUrl(url);
  };  

  // 切换无痕模式
  const handleIncognitoChange = (checked) => {
    setIncognitoMode(checked);
    console.log(checked);
    
    localStorage.setItem('edgetab_incognito', checked ? '1' : '0');
    setModeText(localStorage.getItem('edgetab_incognito') === '1'? "无痕模式":"有痕模式")
    // 开启时检查扩展是否允许在无痕/InPrivate 中运行
    if (checked && typeof chrome !== 'undefined' && chrome.extension?.isAllowedIncognitoAccess) {
      chrome.extension.isAllowedIncognitoAccess((allowed) => {
        if (!allowed) {
          message.warning('无痕模式需要先在扩展管理页开启“允许在 InPrivate 中运行”，否则将按普通模式打开');
        }
      });
    }
  };

  // 生成网站图标图片标签（带多源 fallback）
  const FaviconImg = ({ url, domain }) => {
    const sources = [
      `https://${domain}/favicon.ico`,
      `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
      `https://icons.duckduckgo.com/ip3/${domain}.ico`,
    ];
    const [index, setIndex] = useState(0);

    const handleError = (e) => {
      if (index < sources.length - 1) {
        setIndex(index + 1);
      } else {
        e.target.style.display = 'none';
      }
    };

    return (
      <img
        src={sources[index]}
        alt=""
        className="favicon"
        onError={handleError}
      />
    );
  };

  // 提取域名显示
  const getDomain = (url) => {
    try {
      const u = new URL(url);
      return u.hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  return (
    <div
      className="container"
      style={bgImage ? {
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      } : {}}
    >
        {/* 背景遮罩，让文字在图片上依然清晰 */}
        <div className="bg-overlay" />

        {/* 无痕模式开关 */}
        <div className="incognito-toggle">
          <span className="incognito-label">{modeText}</span>
          <Switch
            checked={incognitoMode}
            onChange={handleIncognitoChange}
            checkedChildren={<EyeInvisibleOutlined style={{ fontSize: 10 }} />}
            unCheckedChildren={<EyeOutlined style={{ fontSize: 10 }} />}
            style={incognitoMode ? { background: 'rgba(10, 10, 10, 0.9)' } : undefined}
          />
        </div>

        {/* 时钟 */}
        <div className="clock">{time}</div>

        {/* 问候语 — 每日一言 + 打字机效果 */}
        <GreetingMessage />

        {/* 搜索引擎选择 */}
        <div className="engine-selector">
          {searchEngines.map((se) => (
            <button
              key={se.key}
              className={`engine-btn ${engine === se.key ? 'active' : ''}`}
              onClick={() => switchEngine(se.key)}
              style={engine === se.key ? { borderColor: se.color, color: se.color } : {}}
            >
              {se.name}
            </button>
          ))}
        </div>

        {/* 搜索框 */}
        <form onSubmit={handleSearch} className="search-form">
          <Input
            size="large"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              engine === 'google' ? 'Google 搜索...' :
              engine === 'bing' ? 'Bing 搜索...' :
              engine === 'duckduckgo' ? 'DuckDuckGo 搜索...' :
              'Yandex 搜索...'
            }
            prefix={<SearchOutlined style={{ color: 'rgba(255,255,255,0.35)' }} />}
            className="search-input"
          />
        </form>

        {/* 收藏夹栏 */}
        {loaded && (
          <div className="bookmarks-section">
            {bookmarkFolders.length === 0 && otherBookmarks.length === 0 ? (
              <div className="bookmarks-empty">暂无收藏夹数据</div>
            ) : (
              <>
                {/* 文件夹分类 */}
                <div className="bookmarks-grid">
                  {bookmarkFolders.map((folder) => (
                    <div key={folder.title} className="bookmark-folder">
                      <div className="folder-title">{folder.title}</div>
                      <div className="folder-links">
                        {folder.links.map((link) => (
                          <Tooltip key={link.url} title={getDomain(link.url)}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bookmark-link"
                              onClick={(e) => handleBookmarkClick(e, link.url)}
                            >
                              <FaviconImg url={link.url} domain={getDomain(link.url)} />
                              <span className="link-title">{link.title}</span>
                            </a>
                          </Tooltip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 其他（根目录链接） */}
                {otherBookmarks.length > 0 && (
                  <div className="bookmark-folder other-section">
                    <div className="folder-title">其他</div>
                    <div className="folder-links">
                      {otherBookmarks.map((link) => (
                        <Tooltip key={link.url} title={getDomain(link.url)}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bookmark-link"
                            onClick={(e) => handleBookmarkClick(e, link.url)}
                          >
                            <FaviconImg url={link.url} domain={getDomain(link.url)} />
                            <span className="link-title">{link.title}</span>
                          </a>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
    </div>
  );
}

export default function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1677ff',
          colorBgBase: 'transparent',
          colorTextBase: '#1f1f1f',
        },
      }}
    >
      <AntApp>
        <AppContent />
      </AntApp>
    </ConfigProvider>
  );
}
