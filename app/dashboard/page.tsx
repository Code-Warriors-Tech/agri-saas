"use client";

import { useEffect, useState } from "react";
import {
  FiSun,
  FiCloud,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiTrendingUp,
  FiPackage,
  FiUsers,
  FiMapPin,
  FiCalendar,
  FiArrowRight,
  FiGrid,
  FiDollarSign,
  FiPlus,
  FiActivity,
} from "react-icons/fi";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OnboardingChecklist } from "../../components/OnboardingChecklist";
import { RoleBadge } from "../../components/RoleBadge";
import { useAuth } from "../../components/AuthProvider";
import { useLanguage } from "../../components/LanguageSelector";
import { canAccess, canAccessAnalytics } from "../../lib/permissions";
import { isFreeSubscriptionPlan } from "../../lib/subscription-plans";
import { getRoleSummary, getDateLocale } from "../../lib/i18n";
import { formatNaira } from "../../lib/format";

type DashboardData = {
  stats: {
    totalFarms: number;
    plantedFields: number;
    estimatedYield: number;
    pendingTasks: number;
    lowInventoryItems: number;
    teamMembers: number;
    totalLivestockHeads: number;
    cropCount?: number;
    inventoryCount?: number;
    taskCount?: number;
  };
  revenue: {
    total: number;
    cropSales: number;
    grants: number;
    other: number;
    seasonTarget: number;
    change: string;
  };
  weather: {
    temperature: number;
    conditions: string;
    humidity: number;
    windSpeed: number;
    location: string;
    observedAt?: string;
    locationAccuracy?: "gps" | "region";
    advice?: string;
    adviceSource?: "ai" | "rules";
  } | null;
  cropStatus: {
    id: string;
    name: string;
    field: string;
    progress: number;
    status: string;
    stage: string;
  }[];
  inventoryAlerts: {
    id: string;
    item: string;
    level: string;
    threshold: string;
    status: string;
  }[];
  upcomingTasks: {
    id: string;
    title: string;
    assignee: string;
    due: string;
    priority: string;
  }[];
  recentActivities: {
    id: string;
    action: string;
    user: string;
    time: string;
    type: string;
  }[];
  yieldTrends: { season: string; yield: number }[];
};

const emptyDashboard: DashboardData = {
  stats: {
    totalFarms: 0,
    plantedFields: 0,
    estimatedYield: 0,
    pendingTasks: 0,
    lowInventoryItems: 0,
    teamMembers: 0,
    totalLivestockHeads: 0,
  },
  revenue: {
    total: 0,
    cropSales: 0,
    grants: 0,
    other: 0,
    seasonTarget: 0,
    change: "No revenue data yet",
  },
  weather: null,
  cropStatus: [],
  inventoryAlerts: [],
  upcomingTasks: [],
  recentActivities: [],
  yieldTrends: [],
};

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<DashboardData>(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const role = user?.role;
  const plan = user?.organization?.plan ?? "free";
  const showProOverview = !isFreeSubscriptionPlan(plan);
  const showAnalytics = canAccessAnalytics(role, plan);
  const showRevenue = showAnalytics;
  const canManageFarms = canAccess(role, "canManageFarms");
  const canViewFarms = canAccess(role, "canViewFarms");
  const canViewCrops = canAccess(role, "canViewCrops");

  useEffect(() => {
    if (user?.role === "SUPER_ADMIN") {
      router.replace("/admin");
    }
  }, [router, user?.role]);

  useEffect(() => {
    if (user?.role === "SUPER_ADMIN") {
      return;
    }

    setMounted(true);
    const refreshLiveWeather = () => {
      fetch("/api/weather/live")
        .then((res) => (res.ok ? res.json() : null))
        .then((payload: { weather?: DashboardData["weather"] } | null) => {
          const weather = payload?.weather;
          if (weather) setData((current) => ({ ...current, weather }));
        })
        .catch(() => undefined);
    };
    fetch("/api/dashboard")
      .then((res) => (res.ok ? res.json() : emptyDashboard))
      .then((payload) => {
        setData({ ...emptyDashboard, ...payload });
        refreshLiveWeather();
      })
      .finally(() => setLoading(false));

    const refreshTimer = window.setInterval(refreshLiveWeather, 5 * 60 * 1000);
    return () => window.clearInterval(refreshTimer);
  }, [user?.role]);

  if (user?.role === "SUPER_ADMIN") {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>{t("admin.loading")}</p>
      </div>
    );
  }

  if (!mounted || loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>{t("dashboard.loading")}</p>
      </div>
    );
  }

  const maxYield = Math.max(...data.yieldTrends.map((t) => t.yield), 1);

  return (
    <div className="dashboard-page">
      <section className="dashboard-header">
        <div>
          <div className="page-header-title-row">
            <h1>{t("dashboard.welcome", { name: user?.name?.split(" ")[0] || t("dashboard.defaultName") })}</h1>
            <RoleBadge />
          </div>
          <p>
            {getRoleSummary(locale, role) ?? t("dashboard.overviewFallback")}
          </p>
          <div className="quick-actions" style={{ marginTop: 16 }}>
            {canAccess(role, "canManageUsers") ? (
              <Link href="/team#invite" className="quick-action-btn">
                <FiUsers /> {t("dashboard.quickActions.invite")}
              </Link>
            ) : null}
            {canManageFarms ? (
              <Link href="/farms" className="quick-action-btn">
                <FiPlus /> {t("dashboard.quickActions.addFarm")}
              </Link>
            ) : null}
            {canAccess(role, "canManageLivestock") ? (
              <Link href="/livestock" className="quick-action-btn">
                <FiActivity /> {t("dashboard.quickActions.livestock")}
              </Link>
            ) : null}
            {canAccess(role, "canViewTasks") ? (
              <Link href="/tasks" className="quick-action-btn">
                <FiClock /> {t("dashboard.quickActions.tasks")}
              </Link>
            ) : null}
            <Link href="/notifications" className="quick-action-btn">
              <FiAlertTriangle /> {t("dashboard.quickActions.alerts")}
            </Link>
          </div>
        </div>
        <div className="header-actions">
          <span className="date-display">
            {new Date().toLocaleDateString(getDateLocale(locale), {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
      </section>

      <OnboardingChecklist
        stats={{
          totalFarms: data.stats.totalFarms,
          cropCount: data.stats.cropCount ?? 0,
          inventoryCount: data.stats.inventoryCount ?? 0,
          taskCount: data.stats.taskCount ?? 0,
        }}
      />

      <section className="stats-section">
        {canViewFarms ? (
          <div className="stat-card">
            <div className="stat-icon farms">
              <FiMapPin />
            </div>
            <div className="stat-content">
              <span className="stat-value">{data.stats.totalFarms}</span>
              <span className="stat-label">{t("dashboard.stats.activeFarms")}</span>
            </div>
            <Link href="/farms" className="stat-link">
              <FiArrowRight />
            </Link>
          </div>
        ) : null}

        {canViewFarms ? (
          <div className="stat-card">
            <div className="stat-icon fields">
              <FiGrid />
            </div>
            <div className="stat-content">
              <span className="stat-value">{data.stats.plantedFields}</span>
              <span className="stat-label">{t("dashboard.stats.fields")}</span>
            </div>
            <Link href="/farms" className="stat-link">
              <FiArrowRight />
            </Link>
          </div>
        ) : null}

        {canAccess(role, "canViewLivestock") ? (
          <div className="stat-card">
            <div className="stat-icon fields">
              <FiActivity />
            </div>
            <div className="stat-content">
              <span className="stat-value">{data.stats.totalLivestockHeads ?? 0}</span>
              <span className="stat-label">{t("dashboard.stats.livestockHeads")}</span>
            </div>
            <Link href="/livestock" className="stat-link">
              <FiArrowRight />
            </Link>
          </div>
        ) : null}

        <div className="stat-card">
          <div className="stat-icon yield">
            <FiTrendingUp />
          </div>
          <div className="stat-content">
            <span className="stat-value">{data.stats.estimatedYield}</span>
            <span className="stat-label">{t("dashboard.stats.estYield")}</span>
          </div>
          {showAnalytics ? (
            <Link href="/analytics" className="stat-link">
              <FiArrowRight />
            </Link>
          ) : null}
        </div>

        <div className="stat-card">
          <div className="stat-icon tasks">
            <FiClock />
          </div>
          <div className="stat-content">
            <span className="stat-value">{data.stats.pendingTasks}</span>
            <span className="stat-label">{t("dashboard.stats.pendingTasks")}</span>
          </div>
          <Link href="/tasks" className="stat-link">
            <FiArrowRight />
          </Link>
        </div>

        <div className="stat-card">
          <div className="stat-icon inventory">
            <FiPackage />
          </div>
          <div className="stat-content">
            <span className="stat-value">{data.stats.lowInventoryItems}</span>
            <span className="stat-label">{t("dashboard.stats.lowStock")}</span>
          </div>
          <Link href="/inventory" className="stat-link">
            <FiArrowRight />
          </Link>
        </div>

        <div className="stat-card">
          <div className="stat-icon team">
            <FiUsers />
          </div>
          <div className="stat-content">
            <span className="stat-value">{data.stats.teamMembers}</span>
            <span className="stat-label">{t("dashboard.stats.teamMembers")}</span>
          </div>
          <Link href="/team" className="stat-link">
            <FiArrowRight />
          </Link>
        </div>
      </section>

      <div className="dashboard-grid">
        {showRevenue ? (
          <section className="widget revenue-widget">
            <div className="widget-header">
              <h3>{t("dashboard.widgets.revenue")}</h3>
              {showAnalytics ? (
                <Link href="/analytics" className="widget-link">
                  {t("dashboard.widgetLinks.fullReport")}
                </Link>
              ) : null}
            </div>
            <div className="revenue-main">
              <span className="revenue-value">{formatNaira(data.revenue.total)}</span>
              <span className="revenue-change">{data.revenue.change}</span>
            </div>
            <div className="revenue-breakdown">
              <div className="revenue-item">
                <span>{t("dashboard.revenue.cropSales")}</span>
                <strong>{formatNaira(data.revenue.cropSales)}</strong>
              </div>
              <div className="revenue-item">
                <span>{t("dashboard.revenue.grants")}</span>
                <strong>{formatNaira(data.revenue.grants)}</strong>
              </div>
              <div className="revenue-item">
                <span>{t("dashboard.revenue.other")}</span>
                <strong>{formatNaira(data.revenue.other)}</strong>
              </div>
              <div className="revenue-item">
                <span>
                  <FiDollarSign style={{ display: "inline", verticalAlign: "middle" }} /> {t("dashboard.revenue.seasonTarget")}
                </span>
                <strong>{formatNaira(data.revenue.seasonTarget)}</strong>
              </div>
            </div>
          </section>
        ) : null}

        <section className="widget weather-widget">
          <div className="widget-header">
            <h3>{t("dashboard.widgets.weather")}</h3>
            {data.weather ? (
              <span className="widget-location">
                <FiMapPin /> {data.weather.location}
              </span>
            ) : null}
          </div>
          {data.weather ? (
            <div className="weather-content">
              <div className="weather-main">
                <div className="weather-icon">
                  {data.weather.conditions.toLowerCase().includes("sun") ? <FiSun /> : <FiCloud />}
                </div>
                <div className="weather-temp">
                  <span className="temp-value">{data.weather.temperature}°C</span>
                  <span className="temp-condition">{data.weather.conditions}</span>
                </div>
              </div>
              <div className="weather-details">
                <div className="weather-detail">
                  <span className="detail-label">{t("dashboard.weather.humidity")}</span>
                  <span className="detail-value">{data.weather.humidity}%</span>
                </div>
                <div className="weather-detail">
                  <span className="detail-label">{t("dashboard.weather.windSpeed")}</span>
                  <span className="detail-value">{data.weather.windSpeed} km/h</span>
                </div>
              </div>
              {data.weather.advice ? (
                <p className="form-hint">
                  <strong>{data.weather.adviceSource === "ai" ? "AI farm advice:" : "Farm advice:"}</strong> {data.weather.advice}
                  {data.weather.locationAccuracy === "region" ? " Location is approximate; add farm GPS coordinates for precision." : ""}
                </p>
              ) : null}
              {data.weather.observedAt ? <p className="form-hint">Live reading: {new Date(data.weather.observedAt).toLocaleString("en-NG")}. Refreshes every 5 minutes.</p> : null}
            </div>
          ) : (
            <p className="form-hint">{t("dashboard.empty.noWeather")}</p>
          )}
        </section>

        {showProOverview && canViewCrops ? (
          <section className="widget crop-status-widget">
            <div className="widget-header">
              <h3>{t("dashboard.widgets.cropStatus")}</h3>
              <Link href="/crops" className="widget-link">
                {t("dashboard.widgetLinks.viewAll")}
              </Link>
            </div>
            {data.cropStatus.length === 0 ? (
              <p className="form-hint">{t("dashboard.empty.noCrops")}</p>
            ) : (
              <div className="crop-status-list">
                {data.cropStatus.map((crop) => (
                  <div key={crop.id} className="crop-status-item">
                    <div className="crop-info">
                      <span className="crop-name">{crop.name}</span>
                      <span className="crop-field">{crop.field}</span>
                    </div>
                    <div className="crop-progress">
                      <div className="progress-bar">
                        <div className={`progress-fill ${crop.status}`} style={{ width: `${crop.progress}%` }} />
                      </div>
                      <span className="progress-text">{crop.progress}%</span>
                    </div>
                    <div className={`crop-stage ${crop.status}`}>
                      {crop.status === "healthy" ? <FiCheckCircle /> : <FiAlertTriangle />}
                      <span>{crop.stage}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {showProOverview ? (
        <section className="widget yield-widget">
          <div className="widget-header">
            <h3>{t("dashboard.widgets.yieldTrends")}</h3>
            {showAnalytics ? (
              <Link href="/analytics" className="widget-link">
                {t("dashboard.widgetLinks.viewReport")}
              </Link>
            ) : null}
          </div>
          {data.yieldTrends.length === 0 ? (
            <p className="form-hint">{t("dashboard.empty.noYield")}</p>
          ) : (
            <div className="yield-chart">
              <div className="chart-container">
                {data.yieldTrends.map((item) => (
                  <div key={item.season} className="chart-bar-wrapper">
                    <div className="chart-bar" style={{ height: `${(item.yield / maxYield) * 100}%` }}>
                      <span className="chart-value">{item.yield}t</span>
                    </div>
                    <span className="chart-label">{item.season}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
        ) : null}

        {showProOverview ? (
        <section className="widget inventory-widget">
          <div className="widget-header">
            <h3>{t("dashboard.widgets.inventoryAlerts")}</h3>
            <Link href="/inventory" className="widget-link">
              {t("dashboard.widgetLinks.manage")}
            </Link>
          </div>
          {data.inventoryAlerts.length === 0 ? (
            <p className="form-hint">{t("dashboard.empty.noInventory")}</p>
          ) : (
            <div className="inventory-alerts-list">
              {data.inventoryAlerts.map((item) => (
                <div key={item.id} className={`inventory-alert ${item.status}`}>
                  <div className="alert-icon">
                    <FiAlertTriangle />
                  </div>
                  <div className="alert-content">
                    <span className="alert-name">{item.item}</span>
                    <span className="alert-quantity">
                      {item.level} (min: {item.threshold})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        ) : null}

        {showProOverview ? (
        <section className="widget tasks-widget">
          <div className="widget-header">
            <h3>{t("dashboard.widgets.upcomingTasks")}</h3>
            <Link href="/tasks" className="widget-link">
              {t("dashboard.widgetLinks.viewAll")}
            </Link>
          </div>
          {data.upcomingTasks.length === 0 ? (
            <p className="form-hint">{t("dashboard.empty.noTasks")}</p>
          ) : (
            <div className="tasks-list">
              {data.upcomingTasks.map((task) => (
                <div key={task.id} className="task-item">
                  <div className="task-priority">
                    <span className={`priority-dot ${task.priority}`}></span>
                  </div>
                  <div className="task-content">
                    <span className="task-title">{task.title}</span>
                    <div className="task-meta">
                      <span className="task-date">
                        <FiCalendar /> {task.due}
                      </span>
                      <span className="task-assignee">{task.assignee}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        ) : null}

        <section className="widget activity-widget">
          <div className="widget-header">
            <h3>{t("dashboard.widgets.recentActivity")}</h3>
          </div>
          {data.recentActivities.length === 0 ? (
            <p className="form-hint">{t("dashboard.empty.noActivity")}</p>
          ) : (
            <div className="activity-list">
              {data.recentActivities.map((activity) => (
                <div key={activity.id} className="activity-item">
                  <div className={`activity-icon ${activity.type}`}>
                    {activity.type.includes("harvest") ? <FiCheckCircle /> : <FiClock />}
                  </div>
                  <div className="activity-content">
                    <span className="activity-title">{activity.action}</span>
                    <div className="activity-meta">
                      <span className="activity-user">{activity.user}</span>
                      <span className="activity-time">{activity.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
