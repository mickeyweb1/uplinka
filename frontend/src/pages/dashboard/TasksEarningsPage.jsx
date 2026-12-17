
import { useState } from 'react'
import {
  ClipboardList,
  Wallet,
  Clock,
  ArrowUpRight,
  Info,
  History,
} from 'lucide-react'

function TasksEarningsPage() {
  const [activeTab, setActiveTab] = useState('tasks')

  return (
    <div className="tasks-earnings-page">
      <div className="tasks-earnings-heading">
        <p className="dashboard-eyebrow">
          INDIVIDUAL WORKSPACE
        </p>

        <h2>Tasks & Earnings</h2>

        <p>
          Complete tasks, track your progress and keep an eye
          on the money you earn through Uplinka.
        </p>
      </div>

      <div className="tasks-earnings-notice">
        <Info size={19} />

        <p>
          This is a dashboard preview. Task listings, payment
          records and earnings will be connected to your account
          when the backend is implemented.
        </p>
      </div>

      <div
        className="tasks-earnings-tabs"
        role="tablist"
        aria-label="Tasks and earnings"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tasks'}
          className={activeTab === 'tasks' ? 'active' : ''}
          onClick={() => setActiveTab('tasks')}
        >
          <ClipboardList size={18} />
          Paid Tasks
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'earnings'}
          className={activeTab === 'earnings' ? 'active' : ''}
          onClick={() => setActiveTab('earnings')}
        >
          <Wallet size={18} />
          Earnings
        </button>
      </div>

      {activeTab === 'tasks' && (
        <section className="tasks-earnings-panel" role="tabpanel">
          <div className="tasks-earnings-panel__heading">
            <div>
              <h3>Paid Tasks</h3>
              <p>
                Find tasks from businesses and manage your
                task submissions.
              </p>
            </div>

            <ClipboardList size={25} />
          </div>

          <div className="tasks-earnings-options">
            <article>
              <div className="tasks-earnings-option-icon">
                <ArrowUpRight size={21} />
              </div>

              <h4>Available Tasks</h4>

              <p>
                Explore tasks published by businesses and
                review their payment and completion requirements.
              </p>
            </article>

            <article>
              <div className="tasks-earnings-option-icon">
                <Clock size={21} />
              </div>

              <h4>My Submissions</h4>

              <p>
                Follow the progress of tasks you have accepted
                or submitted for review.
              </p>
            </article>
          </div>

          <div className="tasks-earnings-empty">
            <ClipboardList size={28} />

            <h3>No task activity yet</h3>

            <p>
              Available tasks and your submissions will appear
              here when the task system is connected.
            </p>
          </div>
        </section>
      )}

      {activeTab === 'earnings' && (
        <section className="tasks-earnings-panel" role="tabpanel">
          <div className="tasks-earnings-panel__heading">
            <div>
              <h3>Your Earnings</h3>
              <p>
                Track commissions and payments from completed
                tasks and qualifying referrals.
              </p>
            </div>

            <Wallet size={25} />
          </div>

          <div className="tasks-earnings-options">
            <article>
              <div className="tasks-earnings-option-icon">
                <Wallet size={21} />
              </div>

              <h4>Earnings Overview</h4>

              <p>
                View your recorded earnings, pending amounts
                and completed payments.
              </p>
            </article>

            <article>
              <div className="tasks-earnings-option-icon">
                <History size={21} />
              </div>

              <h4>Transaction History</h4>

              <p>
                Review your payment records and previous
                earnings activity.
              </p>
            </article>
          </div>

          <div className="tasks-earnings-empty">
            <Wallet size={28} />

            <h3>No earnings records yet</h3>

            <p>
              Your verified commissions and task payments
              will appear here when the earnings system is connected.
            </p>
          </div>
        </section>
      )}
    </div>
  )
}

export default TasksEarningsPage
