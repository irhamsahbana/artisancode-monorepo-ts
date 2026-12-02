import { Hono } from 'hono'

import birthdayGreetingRouter from '@/adapter/primary/rest/birthday_greeting/birthday_greeting.index'
import broadcastRouter from '@/adapter/primary/rest/broadcast/broadcast.index'
import businessProfileRouter from '@/adapter/primary/rest/business_profile/business_profile.index'
import categoryRouter from '@/adapter/primary/rest/category/category.index'
import contactRouter from '@/adapter/primary/rest/contact/contact.index'
import customerRouter from '@/adapter/primary/rest/customer/customer.index'
import dashboardRouter from '@/adapter/primary/rest/dashboard/dashboard.index'
import healthRouter from '@/adapter/primary/rest/health/health.index'
import productRouter from '@/adapter/primary/rest/product/product.index'
import projectRouter from '@/adapter/primary/rest/project/project.index'
import quotationRouter from '@/adapter/primary/rest/quotation/quotation.index'
import ratingRouter from '@/adapter/primary/rest/rating/rating.index'
import roleRouter, {
  permissionRouter,
} from '@/adapter/primary/rest/role_and_permission/role_and_permission.index'
import setupRouter from '@/adapter/primary/rest/setup/setup.index'
import systemMailRouter from '@/adapter/primary/rest/system_mail/system_mail.index'
import uomRouter, { unitConversionRouter } from '@/adapter/primary/rest/uom/uom.index'
import userRouter from '@/adapter/primary/rest/user/user.index'
import webhookRouter from '@/adapter/primary/rest/webhook/webhook.index'
import whatsappRouter from '@/adapter/primary/rest/whatsapp/whatsapp.index'
import whatsappLoginRouter from '@/adapter/primary/rest/whatsapp_login/whatsapp_login.index'

const router = new Hono()

// Infrastructure
router.route('/health', healthRouter)
router.route('/setup', setupRouter)

// Identity & Access
router.route('/users', userRouter)
router.route('/roles', roleRouter)
router.route('/permissions', permissionRouter)
router.route('/system-mail', systemMailRouter)
router.route('/auth/whatsapp-login', whatsappLoginRouter)
router.route('/whatsapp', whatsappRouter)

// Core CRM
router.route('/business-profile', businessProfileRouter)
router.route('/dashboard', dashboardRouter)
router.route('/categories', categoryRouter)
router.route('/customers', customerRouter)
router.route('/contacts', contactRouter)

// Catalog & Project
router.route('/uoms', uomRouter)
router.route('/unit-conversions', unitConversionRouter)
router.route('/products', productRouter)
router.route('/projects', projectRouter)
router.route('/quotations', quotationRouter)
router.route('/ratings', ratingRouter)

// Marketing
router.route('/broadcasts', broadcastRouter)
router.route('/birthday-greeting', birthdayGreetingRouter)

// Payments
router.route('/webhooks', webhookRouter)

export default router
