import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Download, Trash2, Calendar, DollarSign, FileText, Upload } from 'lucide-react';

const LoanDetails = () => {
  const { loanId } = useParams();
  const navigate = useNavigate();
  const [loan, setLoan] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [payments, setPayments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [documentDialogOpen, setDocumentDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    payment_amount: '',
    payment_method: '',
    notes: '',
  });

  const [documentForm, setDocumentForm] = useState({
    document_type: '',
    file: null,
  });

  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    fetchLoanDetails();
  }, [loanId]);

  const fetchLoanDetails = async () => {
    try {
      const [loanRes, paymentsRes, documentsRes] = await Promise.all([
        api.get(`/loans/${loanId}`),
        api.get(`/payments?loan_id=${loanId}`),
        api.get(`/documents?loan_id=${loanId}`)
      ]);

      setLoan(loanRes.data);
      setPayments(paymentsRes.data);
      setDocuments(documentsRes.data);

      // Fetch customer details
      const customerRes = await api.get(`/customers/${loanRes.data.customer_id}`);
      setCustomer(customerRes.data);
    } catch (error) {
      toast.error('Failed to fetch loan details');
      navigate('/loans');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments', {
        loan_id: loanId,
        payment_amount: parseFloat(paymentForm.payment_amount),
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes || null,
      });
      toast.success('Payment recorded successfully');
      setPaymentDialogOpen(false);
      setPaymentForm({ payment_amount: '', payment_method: '', notes: '' });
      fetchLoanDetails();
    } catch (error) {
      toast.error('Failed to record payment');
    }
  };

  const handleDocumentSubmit = async (e) => {
    e.preventDefault();
    if (!documentForm.file) {
      toast.error('Please select a file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', documentForm.file);

      await api.post(`/documents?loan_id=${loanId}&document_type=${documentForm.document_type}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      toast.success('Document uploaded successfully');
      setDocumentDialogOpen(false);
      setDocumentForm({ document_type: '', file: null });
      fetchLoanDetails();
    } catch (error) {
      toast.error('Failed to upload document');
    }
  };

  const handleStatusUpdate = async () => {
    try {
      await api.put(`/loans/${loanId}`, { status: newStatus });
      toast.success('Loan status updated successfully');
      setStatusDialogOpen(false);
      fetchLoanDetails();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeletePayment = async (paymentId) => {
    if (!window.confirm('Are you sure you want to delete this payment?')) return;
    
    try {
      await api.delete(`/payments/${paymentId}`);
      toast.success('Payment deleted successfully');
      fetchLoanDetails();
    } catch (error) {
      toast.error('Failed to delete payment');
    }
  };

  const handleDeleteDocument = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await api.delete(`/documents/${documentId}`);
      toast.success('Document deleted successfully');
      fetchLoanDetails();
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const handleDownloadDocument = async (documentId, filename) => {
    try {
      const response = await api.get(`/documents/${documentId}`);
      const base64Data = response.data.file_data;
      
      // Convert base64 to blob
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray]);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error('Failed to download document');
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

  const totalPayments = payments.reduce((sum, payment) => sum + payment.payment_amount, 0);
  const remainingAmount = loan ? loan.loan_amount - totalPayments : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!loan || !customer) {
    return <div>Loan not found</div>;
  }

  return (
    <div className="space-y-6" data-testid="loan-details-page">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link to="/loans">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Loans
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Loan Details</h1>
            <p className="text-gray-600">ID: {loan.id}</p>
          </div>
        </div>
        <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="update-status-button" className="bg-gradient-to-r from-blue-500 to-blue-600">
              Update Status
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Loan Status</DialogTitle>
              <DialogDescription>Change the current status of this loan</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Current Status</Label>
                <div className={`px-3 py-2 rounded-md inline-block ${getStatusColor(loan.status)}`}>
                  {loan.status}
                </div>
              </div>
              <div className="space-y-2">
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger data-testid="new-status-select">
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Approved">Approved</SelectItem>
                    <SelectItem value="Rejected">Rejected</SelectItem>
                    <SelectItem value="Disbursed">Disbursed</SelectItem>
                    <SelectItem value="Closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
                  Cancel
                </Button>
                <Button data-testid="confirm-status-button" onClick={handleStatusUpdate} disabled={!newStatus}>
                  Update
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Loan Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-lg border-0">
          <CardHeader>
            <CardTitle>Loan Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Customer Name</p>
                <p className="font-semibold text-gray-800">{customer.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full border inline-block ${getStatusColor(loan.status)}`}>
                  {loan.status}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Loan Type</p>
                <p className="font-semibold text-gray-800">{loan.loan_type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Loan Amount</p>
                <p className="font-bold text-lg text-gray-800">{formatCurrency(loan.loan_amount)}</p>
              </div>
              {loan.interest_rate && (
                <div>
                  <p className="text-sm text-gray-500">Interest Rate</p>
                  <p className="font-semibold text-gray-800">{loan.interest_rate}%</p>
                </div>
              )}
              {loan.tenure_months && (
                <div>
                  <p className="text-sm text-gray-500">Tenure</p>
                  <p className="font-semibold text-gray-800">{loan.tenure_months} months</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-500">Application Date</p>
                <p className="text-gray-700">{formatDate(loan.application_date)}</p>
              </div>
              {loan.approval_date && (
                <div>
                  <p className="text-sm text-gray-500">Approval Date</p>
                  <p className="text-gray-700">{formatDate(loan.approval_date)}</p>
                </div>
              )}
              {loan.disbursement_date && (
                <div>
                  <p className="text-sm text-gray-500">Disbursement Date</p>
                  <p className="text-gray-700">{formatDate(loan.disbursement_date)}</p>
                </div>
              )}
              {loan.closure_date && (
                <div>
                  <p className="text-sm text-gray-500">Closure Date</p>
                  <p className="text-gray-700">{formatDate(loan.closure_date)}</p>
                </div>
              )}
            </div>
            {loan.purpose && (
              <div>
                <p className="text-sm text-gray-500">Purpose</p>
                <p className="text-gray-700">{loan.purpose}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center pb-3 border-b">
                <span className="text-gray-600">Total Amount</span>
                <span className="font-bold text-lg">{formatCurrency(loan.loan_amount)}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b">
                <span className="text-gray-600">Paid Amount</span>
                <span className="font-bold text-lg text-green-600">{formatCurrency(totalPayments)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Remaining</span>
                <span className="font-bold text-lg text-orange-600">{formatCurrency(remainingAmount)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="text-gray-700">{customer.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p className="text-gray-700">{customer.phone}</p>
              </div>
              {customer.address && (
                <div>
                  <p className="text-sm text-gray-500">Address</p>
                  <p className="text-gray-700">{customer.address}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs for Payments and Documents */}
      <Tabs defaultValue="payments" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-800">Payment History</h2>
            <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="add-payment-button" className="bg-gradient-to-r from-green-500 to-green-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Payment
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Record Payment</DialogTitle>
                  <DialogDescription>Add a new payment record for this loan</DialogDescription>
                </DialogHeader>
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="payment_amount">Payment Amount (₹) *</Label>
                    <Input
                      id="payment_amount"
                      data-testid="payment-amount-input"
                      type="number"
                      step="0.01"
                      value={paymentForm.payment_amount}
                      onChange={(e) => setPaymentForm({ ...paymentForm, payment_amount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payment_method">Payment Method *</Label>
                    <Select
                      value={paymentForm.payment_method}
                      onValueChange={(value) => setPaymentForm({ ...paymentForm, payment_method: value })}
                      required
                    >
                      <SelectTrigger data-testid="payment-method-select">
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="Cheque">Cheque</SelectItem>
                        <SelectItem value="Online">Online</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Input
                      id="notes"
                      data-testid="payment-notes-input"
                      value={paymentForm.notes}
                      onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                      placeholder="Optional payment notes"
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setPaymentDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" data-testid="payment-submit-button">Record Payment</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="shadow-lg border-0">
            <CardContent className="p-0">
              {payments.length > 0 ? (
                <div className="divide-y">
                  {payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-4 hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <DollarSign className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{formatCurrency(payment.payment_amount)}</p>
                          <p className="text-sm text-gray-500">
                            {payment.payment_method} • {formatDate(payment.payment_date)}
                          </p>
                          {payment.notes && <p className="text-xs text-gray-400 mt-1">{payment.notes}</p>}
                        </div>
                      </div>
                      <Button
                        data-testid={`delete-payment-${payment.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeletePayment(payment.id)}
                        className="hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No payments recorded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-800">Loan Documents</h2>
            <Dialog open={documentDialogOpen} onOpenChange={setDocumentDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="upload-document-button" className="bg-gradient-to-r from-purple-500 to-purple-600">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Document
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Document</DialogTitle>
                  <DialogDescription>Add a new document for this loan</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleDocumentSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="document_type">Document Type *</Label>
                    <Select
                      value={documentForm.document_type}
                      onValueChange={(value) => setDocumentForm({ ...documentForm, document_type: value })}
                      required
                    >
                      <SelectTrigger data-testid="document-type-select">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ID Proof">ID Proof</SelectItem>
                        <SelectItem value="Address Proof">Address Proof</SelectItem>
                        <SelectItem value="Income Proof">Income Proof</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="file">File *</Label>
                    <Input
                      id="file"
                      data-testid="document-file-input"
                      type="file"
                      onChange={(e) => setDocumentForm({ ...documentForm, file: e.target.files[0] })}
                      required
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setDocumentDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" data-testid="document-submit-button">Upload</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="shadow-lg border-0">
            <CardContent className="p-0">
              {documents.length > 0 ? (
                <div className="divide-y">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <FileText className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{doc.filename}</p>
                          <p className="text-sm text-gray-500">
                            {doc.document_type} • {formatDate(doc.upload_date)}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-1">
                        <Button
                          data-testid={`download-document-${doc.id}`}
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDownloadDocument(doc.id, doc.filename)}
                          className="hover:bg-blue-50"
                        >
                          <Download className="h-4 w-4 text-blue-600" />
                        </Button>
                        <Button
                          data-testid={`delete-document-${doc.id}`}
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No documents uploaded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LoanDetails;
