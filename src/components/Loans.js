import { useState, useEffect } from 'react';
import { api } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { toast } from 'sonner';
import { Plus, Search, Filter, Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const Loans = () => {
  const [loans, setLoans] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [formData, setFormData] = useState({
    customer_id: '',
    loan_amount: '',
    loan_type: '',
    interest_rate: '',
    tenure_months: '',
    purpose: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [loansRes, customersRes] = await Promise.all([
        api.get('/loans'),
        api.get('/customers')
      ]);
      setLoans(loansRes.data);
      setCustomers(customersRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        loan_amount: parseFloat(formData.loan_amount),
        interest_rate: formData.interest_rate ? parseFloat(formData.interest_rate) : null,
        tenure_months: formData.tenure_months ? parseInt(formData.tenure_months) : null,
      };

      if (editingLoan) {
        await api.put(`/loans/${editingLoan.id}`, payload);
        toast.success('Loan updated successfully');
      } else {
        await api.post('/loans', payload);
        toast.success('Loan created successfully');
      }
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operation failed');
    }
  };

  const handleDelete = async (loanId) => {
    if (!window.confirm('Are you sure you want to delete this loan?')) return;
    
    try {
      await api.delete(`/loans/${loanId}`);
      toast.success('Loan deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete loan');
    }
  };

  const handleEdit = (loan) => {
    setEditingLoan(loan);
    setFormData({
      customer_id: loan.customer_id,
      loan_amount: loan.loan_amount.toString(),
      loan_type: loan.loan_type,
      interest_rate: loan.interest_rate?.toString() || '',
      tenure_months: loan.tenure_months?.toString() || '',
      purpose: loan.purpose || '',
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      customer_id: '',
      loan_amount: '',
      loan_type: '',
      interest_rate: '',
      tenure_months: '',
      purpose: '',
    });
    setEditingLoan(null);
  };

  const getCustomerName = (customerId) => {
    const customer = customers.find(c => c.id === customerId);
    return customer?.name || 'Unknown';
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

  const filteredLoans = loans.filter((loan) => {
    const matchesSearch = 
      getCustomerName(loan.customer_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.loan_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || loan.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="loans-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Loans</h1>
          <p className="text-gray-600">Manage loan applications and track their status</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button data-testid="add-loan-button" className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              Add Loan
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingLoan ? 'Edit Loan' : 'Add New Loan'}</DialogTitle>
              <DialogDescription>
                {editingLoan ? 'Update loan information' : 'Create a new loan application'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customer_id">Customer *</Label>
                <Select
                  value={formData.customer_id}
                  onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
                  required
                >
                  <SelectTrigger data-testid="loan-customer-select">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="loan_amount">Loan Amount (₹) *</Label>
                  <Input
                    id="loan_amount"
                    data-testid="loan-amount-input"
                    type="number"
                    step="0.01"
                    value={formData.loan_amount}
                    onChange={(e) => setFormData({ ...formData, loan_amount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="loan_type">Loan Type *</Label>
                  <Select
                    value={formData.loan_type}
                    onValueChange={(value) => setFormData({ ...formData, loan_type: value })}
                    required
                  >
                    <SelectTrigger data-testid="loan-type-select">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Personal">Personal</SelectItem>
                      <SelectItem value="Home">Home</SelectItem>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Auto">Auto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="interest_rate">Interest Rate (%)</Label>
                  <Input
                    id="interest_rate"
                    data-testid="loan-interest-input"
                    type="number"
                    step="0.01"
                    value={formData.interest_rate}
                    onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tenure_months">Tenure (Months)</Label>
                  <Input
                    id="tenure_months"
                    data-testid="loan-tenure-input"
                    type="number"
                    value={formData.tenure_months}
                    onChange={(e) => setFormData({ ...formData, tenure_months: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="purpose">Purpose</Label>
                <Input
                  id="purpose"
                  data-testid="loan-purpose-input"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="Brief description of loan purpose"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="loan-submit-button" className="bg-gradient-to-r from-blue-500 to-blue-600">
                  {editingLoan ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-lg border-0">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                data-testid="loan-search-input"
                placeholder="Search by customer name, loan type, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="w-full md:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="status-filter-select">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                  <SelectItem value="Disbursed">Disbursed</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredLoans.length > 0 ? (
            <div className="space-y-3">
              {filteredLoans.map((loan) => (
                <div key={loan.id} className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-lg hover:shadow-md hover:border-blue-200 transition-all duration-200">
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Customer</p>
                      <p className="font-semibold text-gray-800">{getCustomerName(loan.customer_id)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Loan Type</p>
                      <p className="font-semibold text-gray-800">{loan.loan_type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Amount</p>
                      <p className="font-bold text-gray-800">{formatCurrency(loan.loan_amount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Application Date</p>
                      <p className="text-gray-700">{formatDate(loan.application_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full border whitespace-nowrap ${getStatusColor(loan.status)}`}>
                      {loan.status}
                    </span>
                    <div className="flex space-x-1">
                      <Link to={`/loans/${loan.id}`}>
                        <Button
                          data-testid={`view-loan-${loan.id}`}
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 hover:bg-blue-50"
                        >
                          <Eye className="h-4 w-4 text-blue-600" />
                        </Button>
                      </Link>
                      <Button
                        data-testid={`edit-loan-${loan.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(loan)}
                        className="h-8 w-8 p-0 hover:bg-blue-50"
                      >
                        <Pencil className="h-4 w-4 text-blue-600" />
                      </Button>
                      <Button
                        data-testid={`delete-loan-${loan.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(loan.id)}
                        className="h-8 w-8 p-0 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">No loans found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Loans;