import { useState, useEffect } from 'react';
import { api } from '@/App';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Users, FileText, DollarSign, TrendingUp, Clock, CheckCircle, XCircle, Send, Ban } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      Pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      Approved: 'bg-blue-100 text-blue-700 border-blue-200',
      Rejected: 'bg-red-100 text-red-700 border-red-200',
      Disbursed: 'bg-green-100 text-green-700 border-green-200',
      Closed: 'bg-gray-100 text-gray-700 border-gray-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600">Overview of your loan management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md animate-fadeIn">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Customers</CardTitle>
            <Users className="h-5 w-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800" data-testid="total-customers">{stats?.total_customers || 0}</div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md animate-fadeIn" style={{ animationDelay: '0.1s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Loans</CardTitle>
            <FileText className="h-5 w-5 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800" data-testid="total-loans">{stats?.total_loans || 0}</div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md animate-fadeIn" style={{ animationDelay: '0.2s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Disbursed Amount</CardTitle>
            <DollarSign className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800" data-testid="disbursed-amount">
              {formatCurrency(stats?.total_disbursed_amount || 0)}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md animate-fadeIn" style={{ animationDelay: '0.3s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Pending Loans</CardTitle>
            <TrendingUp className="h-5 w-5 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800" data-testid="pending-loans">{stats?.pending_loans || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Loan Status Breakdown */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="text-xl">Loan Status Breakdown</CardTitle>
          <CardDescription>Distribution of loans by status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-lg border border-yellow-100">
              <Clock className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold text-yellow-700">{stats?.pending_loans || 0}</p>
                <p className="text-xs text-yellow-600">Pending</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
              <CheckCircle className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-blue-700">{stats?.approved_loans || 0}</p>
                <p className="text-xs text-blue-600">Approved</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-red-50 rounded-lg border border-red-100">
              <XCircle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-2xl font-bold text-red-700">{stats?.rejected_loans || 0}</p>
                <p className="text-xs text-red-600">Rejected</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg border border-green-100">
              <Send className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-green-700">{stats?.disbursed_loans || 0}</p>
                <p className="text-xs text-green-600">Disbursed</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
              <Ban className="h-8 w-8 text-gray-600" />
              <div>
                <p className="text-2xl font-bold text-gray-700">{stats?.closed_loans || 0}</p>
                <p className="text-xs text-gray-600">Closed</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Loans */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="text-xl">Recent Loan Applications</CardTitle>
          <CardDescription>Latest loan submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.recent_loans?.length > 0 ? (
            <div className="space-y-3">
              {stats.recent_loans.map((loan) => (
                <Link key={loan.id} to={`/loans/${loan.id}`}>
                  <div className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-lg hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-pointer">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">{loan.customer_name}</p>
                      <p className="text-sm text-gray-500">{loan.loan_type} • {formatDate(loan.application_date)}</p>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="font-bold text-gray-800">{formatCurrency(loan.loan_amount)}</p>
                      </div>
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(loan.status)}`}>
                        {loan.status}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No recent loans</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;