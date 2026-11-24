import '../styles/about.css'

function StatCard({ value, label }) {
  return (
    <div className="stat-card">
      <p className="stat-card__value">{value}</p>
      <p className="stat-card__label">{label}</p>
    </div>
  )
}

export default StatCard
