const { supabase } = require('../config/supabase');
const { generateEntityId } = require('../utils/crypto');
const { cleanString, isValidEmail } = require('../middleware/validate');

exports.getPortalStats = async (_req, res, next) => {
  try {
    const [instRes, stuRes, certRes, verRes] = await Promise.all([
      supabase.from('institutions').select('*', { count: 'exact', head: true }).eq('approvalStatus', 'APPROVED'),
      supabase.from('students').select('*', { count: 'exact', head: true }),
      supabase.from('certificates').select('*', { count: 'exact', head: true }),
      supabase.from('verification_logs').select('*', { count: 'exact', head: true }),
    ]);

    res.json({
      institutions: instRes.count || 0,
      students: stuRes.count || 0,
      certificates: certRes.count || 0,
      verifications: verRes.count || 0,
    });
  } catch (err) {
    next(err);
  }
};

exports.submitSupportTicket = async (req, res, next) => {
  try {
    const fullName = cleanString(req.body.fullName, 120);
    const email = cleanString(req.body.email, 160).toLowerCase();
    const organization = cleanString(req.body.organization, 160);
    const category = cleanString(req.body.category, 50) || 'GENERAL';
    const subject = cleanString(req.body.subject, 200);
    const message = cleanString(req.body.message, 2000);

    if (!fullName || !isValidEmail(email) || !subject || !message) {
      return res.status(400).json({ message: 'Name, valid email, subject, and message are required.' });
    }

    const ticketId = await generateEntityId('TKT', 'SUPPORT_TICKET');
    const { data: ticket, error } = await supabase
      .from('support_tickets')
      .insert({
        ticketId,
        fullName,
        email,
        organization,
        category,
        subject,
        message,
      })
      .select('ticketId')
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'Support request submitted successfully.',
      ticketId: ticket.ticketId,
    });
  } catch (err) {
    next(err);
  }
};
