// history.js

document.addEventListener("DOMContentLoaded", function () {
  // 变量
  let historyData = null;
  let favoriteCollectedData = null;
  let favoriteCreatedData = null;
  const filterInput = document.getElementById("filter");
  const searchButton = document.getElementById("search");
  const calendarEl = document.getElementById("calendar");
  const historyList = document.getElementById("historyList");
  const favoriteCollectedList = document.getElementById(
    "favoriteCollectedList"
  );
  const favoriteCreatedList = document.getElementById("favoriteCreatedList");

  var filterFunc = function (filterValue) {
    console.log(favoriteCreatedData);
    let filterdFavoriteCreatedData = favoriteCreatedData.filter(
      (favoriteCreatedItem) => favoriteCreatedItem.title.includes(filterValue)
    );

    // 更新收藏列表
    favoriteCreatedList.innerHTML = "";
    filterdFavoriteCreatedData.forEach((favoriteCreatedItem) => {
      const listItem = document.createElement("li");
      listItem.appendChild(document.createTextNode(favoriteCreatedItem.title));
      const mediaList = document.createElement("ul");
      favoriteCreatedItem.medias.forEach((mediaItem) => {
        const mediaListItem = document.createElement("li");
        mediaListItem.appendChild(document.createTextNode(mediaItem.title));
        mediaList.appendChild(mediaListItem);
      });
      listItem.appendChild(mediaList);
      favoriteCreatedList.appendChild(listItem);
    });

    // 更新历史记录
    historyList.innerHTML = "";

    const filteredMediaList = filterdFavoriteCreatedData.reduce((acc, item) => {
      acc.push(
        ...item.medias.map((mediaItem) => ({
          id: mediaItem.id,
          folderInfo: {
            id: item.id,
            color: item.color,
          },
        }))
      );
      return acc;
    }, []);
    const filteredHistoryData = historyData.reduce((acc, historyItem) => {
      const found = filteredMediaList.find(
        (mediaItem) => mediaItem.id === historyItem.kid
      );
      if (found) {
        acc.push({
          ...historyItem,
          folderId: found.folderInfo.id,
          folderColor: found.folderInfo.color,
        });
      }
      return acc;
    }, []);
    if (filteredHistoryData.length) {
      var calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: "dayGridMonth",
        events: filteredHistoryData.map((historyItem) => ({
          title: historyItem.title,
          start: formatDate(new Date(historyItem.view_at * 1000)), // 假设历史记录数据中有时间字段
          backgroundColor: "yellow",
          borderColor: historyItem.folderColor,
          color: historyItem.folderColor,
          textColor: "black",
          display: 'background',
          className: ["history-item"],
          url: "http://www.bilibili.com", // 点击跳转的链接
        })),
      });
      calendar.render();
    } else {
      calendarEl.innerHTML = "<p>No history found.</p>";
    }
  };

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "showHistory") {
      const resData = request.data.list;
      if (resData && resData.length > 0) {
        historyData = resData;

        chrome.storage.local.get(["key"], function (result) {
          filterInput.value = result.key;
          // filterFunc(result.key); // 请求顺序问题，导致这部分现在无法执行
        });
        var calendar = new FullCalendar.Calendar(calendarEl, {
          initialView: "dayGridMonth",
          events: resData.map((historyItem) => ({
            title: historyItem.title,
            start: formatDate(new Date(historyItem.view_at * 1000)), // 假设历史记录数据中有时间字段
            backgroundColor: "yellow",
            borderColor: "red",
            className: ["history-item"],
            url: "http://www.bilibili.com", // 点击跳转的链接
          })),
        });
        calendar.render();
      } else {
        calendarEl.innerHTML = "<p>No history found.</p>";
      }
    }
    if (request.action === "showFavoriteCollected") {
      const resData = request.data.list;
      if (resData && resData.length > 0) {
        resData.forEach((favoriteCollectedItem) => {
          const listItem = document.createElement("li");
          listItem.textContent = favoriteCollectedItem.title;
          favoriteCollectedList.appendChild(listItem);
        });
      } else {
        const listItem = document.createElement("li");
        listItem.textContent = "No favorite collected found";
        favoriteCollectedList.appendChild(listItem);
      }
    }

    if (request.action === "showFavoriteCreated") {
      favoriteCreatedData = request.data.map((item) => {
        return {
          ...item,
          color: generateRandomColorRGB(),
        };
      });
      if (favoriteCreatedData && favoriteCreatedData.length > 0) {
        favoriteCreatedData.forEach((favoriteCollectedItem) => {
          const listItem = document.createElement("li");
          listItem.appendChild(
            document.createTextNode(favoriteCollectedItem.title)
          );
          // const mediaList = document.createElement("ul");
          // favoriteCollectedItem.medias.forEach((mediaItem) => {
          //   const mediaListItem = document.createElement("li");
          //   mediaListItem.appendChild(document.createTextNode(mediaItem.title));
          //   mediaList.appendChild(mediaListItem);
          // });
          // listItem.appendChild(mediaList);
          favoriteCreatedList.appendChild(listItem);
        });
      } else {
        const listItem = document.createElement("li");
        listItem.textContent = "No favorite created found";
        favoriteCreatedList.appendChild(listItem);
      }
    }
  });

  // 发送消息给 background.js，获取历史
  chrome.runtime.sendMessage({ action: "getHistory" });

  // 对收藏夹和历史记录进行筛选
  searchButton.addEventListener("click", () => {
    const filterValue = filterInput.value;
    chrome.storage.local.set({ key: filterValue }, function () {
      console.log("Value is set to " + filterValue);
    });
    filterFunc(filterValue);
  });
});
