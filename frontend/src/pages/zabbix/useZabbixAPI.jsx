import { useRef } from "react";
import API_CONFIG from "./api_config";

const useZabbixAPI = () => {
  const pendingRequests = useRef(new Map());
  const metricsCache = useRef(new Map());
  const CACHE_DURATION = 60000; // 1 minute cache

  const makeRequest = async (method, params = {}) => {
    const requestKey = JSON.stringify({ method, params });
    
    if (pendingRequests.current.has(requestKey)) {
      return pendingRequests.current.get(requestKey);
    }

    const requestPromise = fetch(API_CONFIG.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method,
        params: { ...params, output: 'extend' },
        auth: API_CONFIG.token,
        id: 1,
      }),
    })
    .then(response => response.json())
    .then(data => {
      if (data.error) throw new Error(data.error.data);
      pendingRequests.current.delete(requestKey);
      return data.result;
    })
    .catch(error => {
      pendingRequests.current.delete(requestKey);
      throw error;
    });

    pendingRequests.current.set(requestKey, requestPromise);
    return requestPromise;
  };

  const getHostMetrics = async (hostId, days = 1, customDateRange = null) => {
    const cacheKey = JSON.stringify({ hostId, days, customDateRange });
    const cachedMetrics = metricsCache.current.get(cacheKey);
    
    // Check if cached data is still valid
    if (cachedMetrics && (Date.now() - cachedMetrics.timestamp) < CACHE_DURATION) {
      return cachedMetrics.data;
    }

    const metrics = await refreshHostMetrics(hostId, days, customDateRange);
    
    // Cache the metrics
    metricsCache.current.set(cacheKey, {
      data: metrics,
      timestamp: Date.now()
    });

    return metrics;
  };

  const refreshHostMetrics = async (hostId, days = 1, customDateRange = null) => {
    const metricKeys = {
      icmp_loss: 'icmppingloss',
      icmp_ping: 'icmpping',
      icmp_response_time: 'icmppingsec'
    };

    let now, timeFrom;
    if (customDateRange && customDateRange.from && customDateRange.to) {
      now = Math.floor(customDateRange.to.getTime() / 1000);
      timeFrom = Math.floor(customDateRange.from.getTime() / 1000);
    } else {
      now = Math.floor(Date.now() / 1000);
      timeFrom = now - (days * 24 * 60 * 60);
    }

    const pointLimit = getPointLimit(days);
    const metrics = {};
    
    await Promise.all(
      Object.entries(metricKeys).map(async ([metricName, key]) => {
        try {
          const items = await makeRequest('item.get', {
            hostids: hostId,
            search: { key_: key },
            searchWildcardsEnabled: true
          });

          if (items.length > 0) {
            const history = await makeRequest('history.get', {
              itemids: items[0].itemid,
              time_from: timeFrom,
              time_till: now,
              sortfield: 'clock',
              sortorder: 'DESC',
              limit: pointLimit,
              history: items[0].value_type
            });

            const processedData = processHistoryData(history, days);
            metrics[metricName] = processedData;
          } else {
            metrics[metricName] = [];
          }
        } catch (error) {
          console.error(`Error fetching ${metricName}:`, error);
          metrics[metricName] = [];
        }
      })
    );

    return metrics;
  };

  const processHistoryData = (history, days) => {
    if (history.length === 0) return [];

    const interval = days <= 1 ? 60 : (days <= 7 ? 300 : 3600); // 1min, 5min, 1hour

    // Group data points by interval
    const groupedData = history.reduce((acc, point) => {
      const intervalKey = Math.floor(point.clock / interval) * interval;
      
      if (!acc[intervalKey]) {
        acc[intervalKey] = {
          sum: 0,
          count: 0,
          timestamp: intervalKey
        };
      }
      
      acc[intervalKey].sum += parseFloat(point.value);
      acc[intervalKey].count += 1;
      
      return acc;
    }, {});

    // Convert to array and calculate average
    const processedData = Object.values(groupedData)
      .map(group => ({
        time: formatTime(group.timestamp, days),
        value: Number((group.sum / group.count).toFixed(2))
      }))
      .sort((a, b) => new Date(a.time) - new Date(b.time));

    return processedData;
  };

  const formatTime = (timestamp, days) => {
    const date = new Date(timestamp * 1000);
    if (days <= 1) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days <= 7) {
      return date.toLocaleDateString() + ' ' + 
             date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  const getPointLimit = (days) => {
    if (days <= 1) return 1440; // 24h * 60min
    if (days <= 7) return 10080; // 7j * 24h * 60min
    if (days <= 30) return 43200; // 30j * 24h * 60min
    return 525600; // 365j * 24h * 60min
  };

  return { makeRequest, getHostMetrics };
};

export default useZabbixAPI;