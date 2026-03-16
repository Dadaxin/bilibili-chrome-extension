let cookieString = "";

const requestServer = (url, params, method = "GET", headers = {}) => {
  if (!cookieString) {
    return Promise.reject("No cookies found.");
  }
  return new Promise((resolve, reject) => {
    fetch(url + "?" + new URLSearchParams(params), {
      method: method, // 正确传递请求方法
      headers: {
        cookie: cookieString,
        ...headers,
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((response) => {
        // bilibili 接口响应 { code: 0, data: {}, message: 0 }
        resolve(response.data);
      })
      .catch((error) => {
        reject("Failed to fetch data: " + error.message);
      });
  });
};

chrome.runtime.onInstalled.addListener(() => {
  // 获取 cookies
  chrome.cookies.getAll({ url: "https://www.bilibili.com/" }, (cookies) => {
    cookieString = cookies
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");
  });

  chrome.action.onClicked.addListener(async () => {
    const tab = await chrome.tabs.create({
      url: chrome.runtime.getURL("history.html"),
    });
    // 传递消息到新标签页以获取历史数据
    chrome.tabs.sendMessage(tab.id, { action: "getHistory" });
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getHistory") {
    // 获取收藏夹数据
    const getFavoriteFolderCreatedUrl =
      "https://api.bilibili.com/x/v3/fav/folder/created/list-all";
    const getFavoriteFolderCreatedParams = {
      up_mid: 331877722,
    };
    const getFavoriteCreatedMediaListUrl =
      "https://api.bilibili.com/x/v3/fav/resource/list";

    const getFavoriteFolderCollectedUrl =
      "https://api.bilibili.com/x/v3/fav/folder/collected/list";
    const getFavoriteFolderCollectedParams = {
      pn: 1,
      ps: 20,
      up_mid: 331877722,
      platform: "web",
    };

    requestServer(getFavoriteFolderCreatedUrl, getFavoriteFolderCreatedParams)
      .then((response) => {
        if (!response.list || response.list.length === 0) {
          throw new Error("No folders found.");
        }

        return Promise.all(
          response.list.map((folderInfo) => {
            return requestServer(getFavoriteCreatedMediaListUrl, {
              pn: 1,
              ps: 20,
              media_id: folderInfo.id,
              type: "all",
              platform: "web",
            });
          })
        );
      })
      .then((responses) => {
        const resData = responses.map((response, index) => {
          if (!response.info || !response.medias) {
            throw new Error(`Invalid response for folder index ${index}`);
          }
          return {
            id: response.info.id,
            title: response.info.title,
            medias: response.medias,
          };
        });

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const activeTab = tabs[0];
          if (activeTab) {
            chrome.tabs.sendMessage(activeTab.id, {
              action: "showFavoriteCreated",
              data: resData,
            });
          }
        });
      })
      .catch((error) => {
        console.error("Failed to fetch favorite created:", error);
      });

    requestServer(
      getFavoriteFolderCollectedUrl,
      getFavoriteFolderCollectedParams
    )
      .then((response) => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const activeTab = tabs[0];
          chrome.tabs.sendMessage(activeTab.id, {
            action: "showFavoriteCollected",
            data: response,
          });
        });
      })
      .catch((error) => {
        console.error("Failed to fetch favorite collected:", error);
      });

    // 获取历史数据
    const getHistoryUrl =
      "https://api.bilibili.com/x/web-interface/history/cursor";
    const getHistoryParams = {
      max: 0,
      view_at: 0,
      business: "",
      ps: 30,
    };

    requestServer(getHistoryUrl, getHistoryParams)
      .then((response) => {
        // 将历史数据发送回标签页
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const activeTab = tabs[0];
          chrome.tabs.sendMessage(activeTab.id, {
            action: "showHistory",
            data: response,
          });
        });
      })
      .catch((error) => {
        console.error("Failed to fetch history:", error);
      });

    return true; // 保持消息通道开放以便异步响应
  }
});
