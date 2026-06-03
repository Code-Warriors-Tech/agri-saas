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
} from "react-icons/fi";
import Link from "next/link";
import { RoleBadge } from "../../components/RoleBadge";
import { useAuth } from "../../components/AuthProvider";
import { canAccess, ROLE_SUMMARIES, type RoleKey } from "../../lib/permissions";
import { CASE_STUDY, formatNaira } from "../../lib/case-study";
import {
  dashboardStats,
  dashboardWeather,
  dashboardCropStatus,
  dashboardInventoryAlerts,
  dashboardUpcomingTasks,
  dashboardRecentActivities,
  dashboardYieldTrends,
  dashboardRevenue,
} from "../../lib/demo-dashboard";

export default function DashboardPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const role = user?.role;
  const showRevenue = canAccess(role, "canViewAnalytics");
  const showAnalytics = canAccess(role, "canViewAnalytics");
  const canManageFarms = canAccess(role, "canManageFarms");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Header */}
      <section className="dashboard-header">
        <div>
          <div className="page-header-title-row">
            <h1>Welcome back, {user?.name?.split(" ")[0] || "Farmer"}!</h1>
            <RoleBadge />
          </div>
          <p>
            {ROLE_SUMMARIES[(role ?? "VIEWER") as RoleKey] ??
              "Centralized overview of crop status, weather, inventory, tasks, and revenue."}
          </p>
          <div className="quick-actions" style={{ marginTop: 16 }}>
            {canManageFarms ? (
              <Link href="/farms" className="quick-action-btn">
                <FiPlus /> Add farm
              </Link>
            ) : null}
            {canAccess(role, "canManageTasks") ? (
              <Link href="/tasks" className="quick-action-btn">
                <FiClock /> View tasks
              </Link>
            ) : null}
            <Link href="/notifications" className="quick-action-btn">
              <FiAlertTriangle /> Alerts
            </Link>
          </div>
        </div>
        <div className="header-actions">
          <span className="date-display">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
      </section>

      <div className="onboarding-banner">
        <strong>Onboarding checklist</strong>
        <span>1. Farm profile → 2. Fields & crops → 3. Inventory → 4. Activity tracking</span>
      </div>

      {/* Stats Grid */}
      <section className="stats-section">
        <div className="stat-card">
          <div className="stat-icon farms">
            <FiMapPin />
          </div>
          <div className="stat-content">
            <span className="stat-value">{dashboardStats.totalFarms}</span>
            <span className="stat-label">Active Farms</span>
          </div>
          <Link href="/farms" className="stat-link">
            <FiArrowRight />
          </Link>
        </div>

        <div className="stat-card">
          <div className="stat-icon fields">
            <FiGrid />
          </div>
          <div className="stat-content">
            <span className="stat-value">{dashboardStats.plantedFields}</span>
            <span className="stat-label">Planted Fields</span>
          </div>
          <Link href="/farms" className="stat-link">
            <FiArrowRight />
          </Link>
        </div>

        <div className="stat-card">
          <div className="stat-icon yield">
            <FiTrendingUp />
          </div>
          <div className="stat-content">
            <span className="stat-value">{dashboardStats.estimatedYield}</span>
            <span className="stat-label">Est. Yield (tons)</span>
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
            <span className="stat-value">{dashboardStats.pendingTasks}</span>
            <span className="stat-label">Pending Tasks</span>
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
            <span className="stat-value">{dashboardStats.lowInventoryItems}</span>
            <span className="stat-label">Low Stock Items</span>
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
            <span className="stat-value">3</span>
            <span className="stat-label">Team Members</span>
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
              <h3>Revenue Snapshot</h3>
              {showAnalytics ? (
                <Link href="/analytics" className="widget-link">
                  Full report
                </Link>
              ) : null}
            </div>
            <div className="revenue-main">
              <span className="revenue-value">{formatNaira(dashboardRevenue.total)}</span>
              <span className="revenue-change">{dashboardRevenue.change} vs last season</span>
            </div>
            <div className="revenue-breakdown">
              <div className="revenue-item">
                <span>Crop sales</span>
                <strong>{formatNaira(dashboardRevenue.cropSales)}</strong>
              </div>
              <div className="revenue-item">
                <span>ANCHOR / grants</span>
                <strong>{formatNaira(dashboardRevenue.grants)}</strong>
              </div>
              <div className="revenue-item">
                <span>Other income</span>
                <strong>{formatNaira(dashboardRevenue.other)}</strong>
              </div>
              <div className="revenue-item">
                <span>
                  <FiDollarSign style={{ display: "inline", verticalAlign: "middle" }} /> Season target
                </span>
                <strong>{formatNaira(dashboardRevenue.seasonTarget)}</strong>
              </div>
            </div>
          </section>
        ) : null}

        {/* Weather Widget */}
        <section className="widget weather-widget">
          <div className="widget-header">
            <h3>Weather Overview</h3>
            <span className="widget-location">
              <FiMapPin /> {CASE_STUDY.weatherLocation}
            </span>
          </div>
          <div className="weather-content">
            <div className="weather-main">
              <div className="weather-icon">
                {dashboardWeather.conditions === 'sunny' ? <FiSun /> : <FiCloud />}
              </div>
              <div className="weather-temp">
                <span className="temp-value">{dashboardWeather.temperature} C</span>
                <span className="temp-condition">{dashboardWeather.conditions}</span>
              </div>
            </div>
            <div className="weather-details">
              <div className="weather-detail">
                <span className="detail-label">Humidity</span>
                <span className="detail-value">{dashboardWeather.humidity}%</span>
              </div>
              <div className="weather-detail">
                <span className="detail-label">Wind Speed</span>
                <span className="detail-value">{dashboardWeather.windSpeed} km/h</span>
              </div>
            </div>
          </div>
        </section>

        {/* Crop Status Widget */}
        <section className="widget crop-status-widget">
          <div className="widget-header">
            <h3>Crop Status</h3>
            <Link href="/crops" className="widget-link">View All</Link>
          </div>
          <div className="crop-status-list">
            {dashboardCropStatus.map((crop) => (
              <div key={crop.id} className="crop-status-item">
                <div className="crop-info">
                  <span className="crop-name">{crop.name}</span>
                  <span className="crop-field">{crop.field}</span>
                </div>
                <div className="crop-progress">
                  <div className="progress-bar">
                    <div 
                      className={`progress-fill ${crop.status}`} 
                      style={{ width: `${crop.progress}%` }}
                    />
                  </div>
                  <span className="progress-text">{crop.progress}%</span>
                </div>
                <div className={`crop-stage ${crop.status}`}>
                  {crop.status === 'healthy' && <FiCheckCircle />}
                  {crop.status === 'attention' && <FiAlertTriangle />}
                  {crop.status === 'ready' && <FiSun />}
                  <span>{crop.stage}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Yield Trends Chart */}
        <section className="widget yield-widget">
          <div className="widget-header">
            <h3>Yield Trends</h3>
            {showAnalytics ? <Link href="/analytics" className="widget-link">View Report</Link> : null}
          </div>
          <div className="yield-chart">
            <div className="chart-container">
              {dashboardYieldTrends.map((item) => (
                <div key={item.month} className="chart-bar-wrapper">
                  <div className="chart-bar" style={{ height: `${(item.yield / 15) * 100}%` }}>
                    <span className="chart-value">{item.yield}t</span>
                  </div>
                  <span className="chart-label">{item.month}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Inventory Alerts */}
        <section className="widget inventory-widget">
          <div className="widget-header">
            <h3>Inventory Alerts</h3>
            <Link href="/inventory" className="widget-link">Manage</Link>
          </div>
          <div className="inventory-alerts-list">
            {dashboardInventoryAlerts.map((item) => (
              <div key={item.id} className={`inventory-alert ${item.status}`}>
                <div className="alert-icon">
                  {item.status === 'warning' ? <FiAlertTriangle /> : <FiCheckCircle />}
                </div>
                <div className="alert-content">
                  <span className="alert-name">{item.name}</span>
                  <span className="alert-quantity">
                    {item.quantity} {item.unit} 
                    {item.status === 'warning' && ` (Min: ${item.minQuantity})`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming Tasks */}
        <section className="widget tasks-widget">
          <div className="widget-header">
            <h3>Upcoming Tasks</h3>
            <Link href="/tasks" className="widget-link">View All</Link>
          </div>
          <div className="tasks-list">
            {dashboardUpcomingTasks.map((task) => (
              <div key={task.id} className="task-item">
                <div className="task-priority">
                  <span className={`priority-dot ${task.priority}`}></span>
                </div>
                <div className="task-content">
                  <span className="task-title">{task.title}</span>
                  <div className="task-meta">
                    <span className="task-date">
                      <FiCalendar /> {task.dueDate}
                    </span>
                    <span className="task-assignee">{task.assignee}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="widget activity-widget">
          <div className="widget-header">
            <h3>Recent Activity</h3>
          </div>
          <div className="activity-list">
            {dashboardRecentActivities.map((activity) => (
              <div key={activity.id} className="activity-item">
                <div className={`activity-icon ${activity.type}`}>
                  {activity.type === 'harvest' && <FiCheckCircle />}
                  {activity.type === 'task' && <FiClock />}
                  {activity.type === 'alert' && <FiAlertTriangle />}
                  {activity.type === 'crop' && <FiGrid />}
                </div>
                <div className="activity-content">
                  <span className="activity-title">{activity.title}</span>
                  <div className="activity-meta">
                    <span className="activity-user">{activity.user}</span>
                    <span className="activity-time">{activity.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
