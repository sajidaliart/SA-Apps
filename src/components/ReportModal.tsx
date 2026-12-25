import React, { useState } from 'react';
import { toast } from 'sonner';
import { submitReport } from '../lib/firestoreApi';
import type { ReportType } from '../lib/types';
import { reportFormSchema } from '../lib/validation';
import { Button, Input, Label, Modal, Select, Textarea } from './ui/primitives';

export function ReportModal({
  open,
  onClose,
  appId,
  appName,
  defaultType = 'broken_link',
}: {
  open: boolean;
  onClose: () => void;
  appId?: string;
  appName?: string;
  defaultType?: ReportType;
}) {
  const [reportType, setReportType] = useState<ReportType>(defaultType);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reportFormSchema.safeParse({
      appId: appId || '',
      appName: appName || '',
      reportType,
      message,
      email,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Please check your report details.');
      return;
    }
    setSubmitting(true);
    try {
      await submitReport(parsed.data);
      toast.success('Thank you. Your report has been submitted for review.');
      setMessage('');
      setEmail('');
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={appName ? `Report ${appName}` : 'Report an Issue'}
      description="Let our moderators know about broken links, copyright concerns, or security issues."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="report-type">Issue Type</Label>
          <Select
            id="report-type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
          >
            <option value="broken_link">Broken or outdated download link</option>
            <option value="copyright">Copyright / DMCA concern</option>
            <option value="malware">Suspicious or unsafe source</option>
            <option value="other">Other listing issue</option>
          </Select>
        </div>

        <div>
          <Label htmlFor="report-email">Your Email (optional, kept private)</Label>
          <Input
            id="report-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <Label htmlFor="report-message">Details</Label>
          <Textarea
            id="report-message"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe which link or listing has an issue and any official replacement URL if known..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
