'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { SOFTWARE_NAME, SOFTWARE_TAGLINE } from '@/lib/constants';
import {
  Home, Users, BookOpen, Calendar, FileText, Settings,
  ChevronDown, ChevronRight, UserCheck, Eye, GraduationCap, ClipboardList,
  CreditCard, PieChart, Bot, Star, Layout, FileSpreadsheet, UserPlus, Activity,
  KeyRound, Clock, ArrowUpCircle, MessageSquare, Crown, Building, ArrowRightLeft,
  TrendingUp, FolderOpen, Tag, Plus, Layers, RefreshCw, Ban, Banknote,
  HelpCircle, Tags, Database, List, CheckSquare, BarChart, Store, AlertCircle, Bell,
  BarChart2, Archive, Edit, Send, Info, Smartphone, Cpu, Sliders, SlidersHorizontal,
  Award, Printer, Shield, Upload, Download, CalendarDays, PlusCircle,
  Package, User, MapPin, Gift, TrendingDown, Wallet, History, Video, PenTool,
  ClipboardCheck, Radio, ListChecks, ScanLine, IdCard, Fingerprint, Truck, ArrowDownCircle,
  ShoppingCart, Monitor, PackageCheck, Cog, SquarePen, Briefcase, Coins
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  current?: boolean;
  children?: NavItem[];
  requiredPermissions?: string[];
  moduleCode?: string;
}

export function StaffSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { hasPermission, user, activeModules, schoolInfo } = useAuth();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  // Strict match to prevent overlapping highlights (e.g. All Students vs Register Student)
  const isCurrentPath = (href: string) => {
    if (href === '#') return false;
    return pathname === href;
  };

  const hasAccess = (item: NavItem): boolean => {
    if (user?.is_superuser) {
      if (item.moduleCode) return activeModules.some(m => m.code === item.moduleCode);
      return true;
    }

    // Check module first
    if (item.moduleCode && !activeModules.some(m => m.code === item.moduleCode)) return false;

    // If has children, show only if at least one child is accessible
    if (item.children && item.children.length > 0) {
      return item.children.some(child => hasAccess(child));
    }

    // Leaf item — check permission
    if (item.requiredPermissions && item.requiredPermissions.length > 0) {
      // Any one of the listed permissions grants access.
      return item.requiredPermissions.some(p => hasPermission(p));
    }

    // No permission required — always show
    return true;
  };

  const navItems: NavItem[] = [
    {
      name: 'Dashboard',
      href: '/dashboard/staff',
      icon: <Home className="h-5 w-5" />,
      current: isCurrentPath('/dashboard/staff'),
    },
    {
      name: 'Place Order',
      href: '/dashboard/staff/inventory/sales/new',
      icon: <CreditCard className="h-5 w-5" />,
      current: isCurrentPath('/dashboard/staff/inventory/sales/new'),
      moduleCode: 'inventory',
      requiredPermissions: ['inventory.add_inventorysalemodel'],
    },
    {
      name: 'View Orders',
      href: '/dashboard/staff/inventory/sales',
      icon: <ClipboardList className="h-5 w-5" />,
      current: isCurrentPath('/dashboard/staff/inventory/sales'),
      moduleCode: 'inventory',
      requiredPermissions: ['inventory.add_inventorysalemodel'],
    },
    {
      name: 'Student Management',
      href: '#',
      icon: <Users className="h-5 w-5" />,
      children: [
        {
          name: 'Dashboard',
          href: '/dashboard/staff/students/dashboard',
          icon: <Home className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/dashboard'),
          requiredPermissions: ['student_management.view_statistics'],
        },
        {
          name: 'All Students',
          href: '/dashboard/staff/students',
          icon: <Users className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students'),
          requiredPermissions: ['student_management.view_studentmodel'],
        },
        {
          name: 'Register Student',
          href: '/dashboard/staff/students/register',
          icon: <UserPlus className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/register'),
          requiredPermissions: ['student_management.add_studentmodel'],
        },
        {
          name: 'Bulk Upload',
          href: '/dashboard/staff/students/bulk-upload',
          icon: <Upload className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/bulk-upload'),
          requiredPermissions: ['student_management.add_bulkstudentuploadmodel'],
        },
        {
          name: 'Bulk Update',
          href: '/dashboard/staff/students/bulk-update',
          icon: <SquarePen className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/bulk-update'),
          requiredPermissions: ['student_management.add_bulkstudentuploadmodel'],
        },
        {
          name: 'Alumni',
          href: '/dashboard/staff/students/alumni',
          icon: <GraduationCap className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/alumni'),
          requiredPermissions: ['student_management.view_studentmodel'],
        },
        {
          name: 'Student Guardians',
          href: '/dashboard/staff/students/guardians',
          icon: <Users className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/guardians'),
          requiredPermissions: ['student_management.view_parentmodel'],
        },
        {
          name: 'Login Credentials',
          href: '/dashboard/staff/students/credentials',
          icon: <KeyRound className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/students/credentials'),
          requiredPermissions: ['student_management.view_studentprofilemodel'],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Custom Fields',
              href: '/dashboard/staff/students/custom-fields',
              icon: <Tags className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/students/custom-fields'),
              requiredPermissions: ['student_management.view_studentsettingmodel'],
            },
            {
              name: 'Utilities',
              href: '/dashboard/staff/students/utilities',
              icon: <Database className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/students/utilities'),
              requiredPermissions: ['student_management.view_studentsettingmodel'],
            },
            {
              name: 'Settings',
              href: '/dashboard/staff/students/settings',
              icon: <Settings className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/students/settings'),
              requiredPermissions: ['student_management.view_studentsettingmodel'],
            },
          ],
        },
      ],
    },
    {
      name: 'Academic',
      href: '#',
      icon: <BookOpen className="h-5 w-5" />,
      children: [
        {
          name: 'Class Sections',
          href: '/dashboard/staff/academic/class-sections',
          icon: <Layers className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/class-sections'),
          requiredPermissions: ['academic_structure.view_academic_setup'],
        },
        {
          name: 'Classes',
          href: '/dashboard/staff/academic/classes',
          icon: <GraduationCap className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/classes'),
          requiredPermissions: ['academic_structure.view_academic_setup'],
        },
        {
          name: 'Bulk Teacher Assignment',
          href: '/dashboard/staff/academic/bulk-assign',
          icon: <UserCheck className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/bulk-assign'),
          requiredPermissions: ['academic_structure.view_academic_setup', 'academic_structure.manage_academic_setup'],
        },
        {
          name: 'Subjects',
          href: '/dashboard/staff/academic/subjects',
          icon: <BookOpen className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/subjects'),
          requiredPermissions: ['academic_structure.view_academic_setup'],
        },
        {
          name: 'Time Table',
          href: '/dashboard/staff/academic/timetable',
          icon: <CalendarDays className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/timetable'),
          requiredPermissions: ['academic_structure.view_timetable'],
        },
        {
          name: 'Leadership Roles',
          href: '/dashboard/staff/academic/leadership-roles',
          icon: <Crown className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/leadership-roles'),
          requiredPermissions: ['academic_structure.view_leadership_roles'],
        },
        {
          name: 'Promotion Config',
          href: '/dashboard/staff/academic/promotion-mappings',
          icon: <Settings className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/promotion-mappings'),
          requiredPermissions: ['academic_structure.manage_promotions'],
        },
        {
          name: 'Promote Students',
          href: '/dashboard/staff/academic/promotions',
          icon: <TrendingUp className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/promotions'),
          requiredPermissions: ['academic_structure.manage_promotions'],
        },
        {
          name: 'Subject Groups',
          href: '/dashboard/staff/academic/subject-groups',
          icon: <Layers className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/subject-groups'),
          requiredPermissions: ['academic_structure.view_subject_groups'],
        },
        {
          name: 'Academic Settings',
          href: '/dashboard/staff/academic/settings',
          icon: <Settings className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/academic/settings'),
          requiredPermissions: ['academic_structure.view_academic_settings'],
        },
      ],
    },
    {
      name: 'Learning Management',
      href: '#',
      icon: <Monitor className="h-4 w-4" />,
      moduleCode: 'learning',
      children: [
        // --- DAILY OPERATIONS ---
        {
          name: 'Scheme of Work',
          href: '/dashboard/staff/learning/schemes',
          icon: <CalendarDays className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/learning/schemes'),
          requiredPermissions: ['learning_resources.view_schemeofworkmodel'],
        },
        {
          name: 'Lesson Notes',
          href: '/dashboard/staff/learning/notes',
          icon: <FileText className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/learning/notes'),
          requiredPermissions: ['learning_resources.view_lessonnotemodel'],
        },


        // --- SETUP & CONFIGURATION ---
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [

            {
              name: 'Settings & AI',
              href: '/dashboard/staff/learning/settings',
              icon: <Bot className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/learning/settings'),
              requiredPermissions: ['learning_resources.view_learningresourcessettingsmodel'],
            },
          ]
        },
      ],
    },
        {
      name: 'Assessment',
      href: '#',
      icon: <ClipboardList className="h-5 w-5" />,
      moduleCode: 'assessment',
      children: [
        {
          name: 'All Exams',
          href: '/dashboard/staff/assessment/exams',
          icon: <FileText className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/assessment/exams'),
          requiredPermissions: ['assessment_center.view_exammodel', 'assessment_center.can_publish_exam'],
        },
        {
          name: 'Proctoring',
          href: '/dashboard/staff/assessment/proctoring',
          icon: <Shield className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/assessment/proctoring'),
          requiredPermissions: ['assessment_center.view_exammodel', 'assessment_center.can_publish_exam'],
        },
        {
          name: 'Marking',
          href: '/dashboard/staff/assessment/marking',
          icon: <CheckSquare className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/assessment/marking'),
          requiredPermissions: ['assessment_center.change_studentanswermodel', 'assessment_center.can_publish_exam'],
        },
//         {
//           name: 'Analytics',
//           href: '/dashboard/staff/assessment/analytics',
//           icon: <BarChart className="h-4 w-4" />,
//           current: isCurrentPath('/dashboard/staff/assessment/analytics'),
//           requiredPermissions: ['assessment_center.view_exammodel', 'assessment_center.can_publish_exam'],
//         },
        {
          name: 'Result Transfer',
          href: '/dashboard/staff/assessment/result-transfer',
          icon: <RefreshCw className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/assessment/result-transfer'),
          requiredPermissions: ['assessment_center.view_examresulttransferconfigmodel', 'assessment_center.can_publish_exam'],
        },
        {
          name: 'Question Library',
          href: '#',
          icon: <Database className="h-4 w-4" />,
          children: [
            {
              name: 'Question Banks',
              href: '/dashboard/staff/assessment/question-banks',
              icon: <Database className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/question-banks'),
              requiredPermissions: ['assessment_center.view_questionbankmodel', 'assessment_center.can_publish_exam'],
            },
            {
              name: 'Questions',
              href: '/dashboard/staff/assessment/questions',
              icon: <ListChecks className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/questions'),
              requiredPermissions: ['assessment_center.view_questionmodel', 'assessment_center.can_publish_exam'],
            },
            {
              name: 'Topics',
              href: '/dashboard/staff/assessment/topics',
              icon: <List className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/topics'),
              requiredPermissions: ['assessment_center.view_topicmodel', 'assessment_center.can_publish_exam'],
            },

          ],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Examination Halls',
              href: '/dashboard/staff/assessment/examination-halls',
              icon: <Building className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/examination-halls'),
              requiredPermissions: ['assessment_center.view_examinationhallmodel', 'assessment_center.can_publish_exam'],
            },
            {
              name: 'Devices',
              href: '/dashboard/staff/assessment/devices',
              icon: <Smartphone className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/devices'),
              requiredPermissions: ['assessment_center.view_authorizeddevicemodel', 'assessment_center.can_publish_exam'],
            },
            {
              name: 'CBT App Releases',
              href: '/dashboard/staff/assessment/app-releases',
              icon: <PackageCheck className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/app-releases'),
              requiredPermissions: ['assessment_center.can_publish_exam'],
            },
            {
              name: 'Settings',
              href: '/dashboard/staff/assessment/ai-settings',
              icon: <Bot className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/ai-settings'),
              requiredPermissions: ['assessment_center.view_assessmentaisettingsmodel', 'assessment_center.can_publish_exam'],
            },
            {
              name: 'AI Services',
              href: '/dashboard/staff/assessment/ai-services',
              icon: <Cpu className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/assessment/ai-services'),
              requiredPermissions: ['assessment_center.view_aiserviceconfigmodel', 'assessment_center.can_publish_exam'],
            },
          ],
        },
      ],
    },
    {
      name: 'Results',
      href: '#',
      icon: <Award className="h-5 w-5" />,
      moduleCode: 'result',
      children: [
        {
          name: 'Enter Results',
          href: '/dashboard/staff/result/upload',
          icon: <Edit className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/upload'),
          requiredPermissions: ['result.change_resultmodel'],
        },
        {
          name: 'View Results',
          href: '/dashboard/staff/result/view',
          icon: <Eye className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/view'),
          requiredPermissions: ['result.view_resultmodel'],
        },
        {
          name: 'Result Comments',
          href: '/dashboard/staff/result/comments/select',
          icon: <MessageSquare className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/comments/select'),
          requiredPermissions: ['result.change_resultmodel'],
        },
        {
          name: 'Uploaded Results',
          href: '/dashboard/staff/result/tracking',
          icon: <TrendingUp className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/tracking'),
          requiredPermissions: ['result.view_resultmodel'],
        },
        {
          name: 'Publish Results',
          href: '/dashboard/staff/result/publish',
          icon: <Send className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/publish'),
          requiredPermissions: ['result.view_resultmodel'],
        },
        {
          name: 'Print Results',
          href: '/dashboard/staff/result/print',
          icon: <Printer className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/print'),
          requiredPermissions: ['result.view_resultmodel'],
        },
        {
          name: 'Analytics',
          href: '/dashboard/staff/result/analytics',
          icon: <BarChart2 className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/analytics'),
          requiredPermissions: ['result.view_resultstatisticsmodel'],
        },
        {
          name: 'Archive',
          href: '/dashboard/staff/result/archive',
          icon: <Archive className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/result/archive'),
          requiredPermissions: ['result.view_resultmodel'],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Groups',
              href: '/dashboard/staff/result/groups',
              icon: <Layers className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/groups'),
              requiredPermissions: ['result.view_result_configuration'],
            },
            {
              name: 'Field Sets',
              href: '/dashboard/staff/result/field-sets',
              icon: <List className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/field-sets'),
              requiredPermissions: ['result.view_result_configuration'],
            },
            {
              name: 'Grade Sets',
              href: '/dashboard/staff/result/grade-sets',
              icon: <Star className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/grade-sets'),
              requiredPermissions: ['result.view_result_configuration'],
            },
            {
              name: 'Comments',
              href: '/dashboard/staff/result/comment-templates',
              icon: <MessageSquare className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/comment-templates'),
              requiredPermissions: ['result.view_resultmodel'],
            },
            {
              name: 'Templates',
              href: '/dashboard/staff/result/templates',
              icon: <Layout className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/templates'),
              requiredPermissions: ['result.view_result_configuration'],
            },
            {
              name: 'Settings',
              href: '/dashboard/staff/result/settings',
              icon: <Settings className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/settings'),
              requiredPermissions: ['result.view_resultsettingsmodel'],
            },
            {
              name: 'Behavior',
              href: '/dashboard/staff/result/behavior',
              icon: <Shield className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/behavior'),
              requiredPermissions: ['result.view_result_configuration'],
            },
            {
              name: 'Text Categories',
              href: '/dashboard/staff/result/text-categories',
              icon: <Plus className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/result/text-categories'),
              requiredPermissions: ['result.view_result_configuration'],
            },
          ],
        },
      ],
    },
    {
      name: 'Fee Management',
      href: '#',
      icon: <Banknote className="h-5 w-5" />,
      moduleCode: 'fee',
      children: [
        {
          name: 'Fee Dashboard',
          href: '/dashboard/staff/fee/dashboard',
          icon: <PieChart className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/fee/dashboard'),
          requiredPermissions: ['fee_management.manage_fees'],
        },
        {
          name: 'Billing & Invoices',
          href: '#',
          icon: <FileText className="h-4 w-4" />,
          children: [
            {
              name: 'View Invoices',
              href: '/dashboard/staff/fee/invoices',
              icon: <FileText className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/invoices'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Invoice Generation',
              href: '/dashboard/staff/fee/generation-jobs',
              icon: <Layers className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/generation-jobs'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Correction Batches',
              href: '/dashboard/staff/fee/correction-batches',
              icon: <RefreshCw className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/correction-batches'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
          ],
        },
        {
          name: 'Collections & Debts',
          href: '#',
          icon: <CreditCard className="h-4 w-4" />,
          children: [
            {
              name: 'New Payment',
              href: '/dashboard/staff/fee/payments/new',
              icon: <PlusCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/payments/new'),
              requiredPermissions: ['fee_management.confirm_payment'],
            },
            {
              name: 'View Payments',
              href: '/dashboard/staff/fee/payments',
              icon: <CreditCard className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/payments'),
              requiredPermissions: ['fee_management.confirm_payment'],
            },
            {
              name: 'Debtors',
              href: '/dashboard/staff/fee/debtors',
              icon: <AlertCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/debtors'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Waivers',
              href: '/dashboard/staff/fee/waivers',
              icon: <Shield className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/waivers'),
              requiredPermissions: ['fee_management.approve_fee_waiver'],
            },
            {
              name: 'Notifications',
              href: '/dashboard/staff/fee/reminders',
              icon: <Bell className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/reminders'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
          ],
        },
        {
          name: 'Reports & Analytics',
          href: '/dashboard/staff/fee/reports',
          icon: <BarChart2 className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/fee/reports'),
          requiredPermissions: ['fee_management.manage_fees'],
        },
        {
          name: 'Pricing Architecture',
          href: '#',
          icon: <Layers className="h-4 w-4" />,
          children: [
            {
              name: 'Fee Structures',
              href: '/dashboard/staff/fee/fee-structures',
              icon: <Layers className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/fee-structures'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Fee Items List',
              href: '/dashboard/staff/fee/fees',
              icon: <List className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/fees'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Fee Groups',
              href: '/dashboard/staff/fee/groups',
              icon: <FolderOpen className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/groups'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
          ],
        },
        {
          name: 'Discounts & Concessions',
          href: '#',
          icon: <Tag className="h-4 w-4" />,
          children: [
            {
              name: 'New Enrollment',
              href: '/dashboard/staff/fee/discount-enrollment',
              icon: <UserCheck className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/discount-enrollment'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Student Enrollments',
              href: '/dashboard/staff/fee/discount-enrollments',
              icon: <UserCheck className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/discount-enrollments'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Configurations',
              href: '/dashboard/staff/fee/discounts',
              icon: <Settings className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/discounts'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
            {
              name: 'Application History',
              href: '/dashboard/staff/fee/discount-history',
              icon: <History className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/discount-history'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
          ],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Fee Settings',
              href: '/dashboard/staff/fee/settings',
              icon: <Settings className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/fee/settings'),
              requiredPermissions: ['fee_management.manage_fees'],
            },
          ],
        },
      ],
    },
    {
      name: 'Finance',
      href: '#',
      icon: <Briefcase className="h-5 w-5" />,
      moduleCode: 'finance',
      children: [
        {
          name: 'Finance Dashboard',
          href: '/dashboard/staff/finance/dashboard',
          icon: <PieChart className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/finance/dashboard'),
          requiredPermissions: ['finance.view_expensemodel'],
        },
        {
          name: 'Wallet Activities',
          href: '#',
          icon: <CreditCard className="h-4 w-4" />,
          children: [
            {
              name: 'Deposit',
              href: '/dashboard/staff/finance/deposit',
              icon: <UserPlus className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/deposit'),
              requiredPermissions: ['finance.add_studentfundingmodel'],
            },
            {
              name: 'Deposit History',
              href: '/dashboard/staff/finance/deposits',
              icon: <FileText className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/deposits'),
              requiredPermissions: ['finance.view_studentfundingmodel', 'finance.view_stafffundingmodel'],
            },
            {
              name: 'Wallet Transfer',
              href: '/dashboard/staff/finance/wallet-transfer',
              icon: <ArrowRightLeft className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/wallet-transfer'),
              requiredPermissions: ['finance.view_wallettransfermodel'],
            },
            {
              name: 'Transfers History',
              href: '/dashboard/staff/finance/wallet-transfers',
              icon: <FileText className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/wallet-transfers'),
              requiredPermissions: ['finance.view_wallettransfermodel'],
            },
            {
              name: 'Wallet Balances',
              href: '/dashboard/staff/finance/wallet-balances',
              icon: <Wallet className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/wallet-balances'),
              requiredPermissions: ['finance.view_wallettransactionmodel', 'finance.view_staffwallettransactionmodel'],
            },
            {
              name: 'Fund My Wallet',
              href: '/dashboard/staff/finance/fund',
              icon: <PlusCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/fund'),
              requiredPermissions: [],
            },
            {
              name: 'My Funding History',
              href: '/dashboard/staff/finance/my-funding',
              icon: <User className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/my-funding'),
              requiredPermissions: [],
            },
          ],
        },
        {
          name: 'Income & Expenses',
          href: '#',
          icon: <BarChart2 className="h-4 w-4" />,
          children: [
            {
              name: 'Income Records',
              href: '/dashboard/staff/finance/incomes',
              icon: <TrendingUp className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/incomes'),
              requiredPermissions: ['finance.view_incomemodel'],
            },
            {
              name: 'Add Income',
              href: '/dashboard/staff/finance/incomes/create',
              icon: <Plus className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/incomes/create'),
              requiredPermissions: ['finance.add_incomemodel'],
            },
            {
              name: 'Income Categories',
              href: '/dashboard/staff/finance/incomes/categories',
              icon: <Tag className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/incomes/categories'),
              requiredPermissions: ['finance.view_incomemodel'],
            },
            {
              name: 'Expense Records',
              href: '/dashboard/staff/finance/expenses',
              icon: <TrendingDown className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/expenses'),
              requiredPermissions: ['finance.view_expensemodel'],
            },
            {
              name: 'Add Expense',
              href: '/dashboard/staff/finance/expenses/create',
              icon: <Plus className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/expenses/create'),
              requiredPermissions: ['finance.add_expensemodel'],
            },
            {
              name: 'Expense Categories',
              href: '/dashboard/staff/finance/expenses/categories',
              icon: <Tag className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/expenses/categories'),
              requiredPermissions: ['finance.view_expensemodel'],
            },
          ],
        },
        {
          name: 'Procurement',
          href: '#',
          icon: <Package className="h-4 w-4" />,
          children: [
            {
              name: 'Supplier Payments',
              href: '/dashboard/staff/finance/supplier-payments',
              icon: <CreditCard className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/supplier-payments'),
              requiredPermissions: ['finance.view_supplierpaymentmodel'],
            },
            {
              name: 'Advance Settlements',
              href: '/dashboard/staff/finance/advance-payments',
              icon: <ArrowUpCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/advance-payments'),
              requiredPermissions: ['finance.view_purchaseadvancepaymentmodel', 'finance.view_advancesettlementmodel'],
            },
          ],
        },
        {
          name: 'Reports',
          href: '/dashboard/staff/finance/reports',
          icon: <FileSpreadsheet className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/finance/reports'),
          requiredPermissions: ['finance.view_expensemodel'],
        },
        {
          name: 'Ledger',
          href: '#',
          icon: <BookOpen className="h-4 w-4" />,
          children: [
            {
              name: 'Bank Transactions',
              href: '/dashboard/staff/finance/ledger/bank-transactions',
              icon: <Banknote className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/ledger/bank-transactions'),
              requiredPermissions: ['finance.view_banktransactionmodel'],
            },
            {
              name: 'Student Ledger',
              href: '/dashboard/staff/finance/ledger/wallet-transactions',
              icon: <Wallet className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/ledger/wallet-transactions'),
              requiredPermissions: ['finance.view_wallettransactionmodel'],
            },
            {
              name: 'Staff Ledger',
              href: '/dashboard/staff/finance/ledger/staff-wallet-transactions',
              icon: <Wallet className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/ledger/staff-wallet-transactions'),
              requiredPermissions: ['finance.view_staffwallettransactionmodel'],
            },
            {
              name: 'Online Transactions',
              href: '/dashboard/staff/finance/ledger/online-payments',
              icon: <Activity className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/ledger/online-payments'),
              requiredPermissions: ['finance.view_onlinepaymenttransactionmodel'],
            },
          ],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Bank Accounts',
              href: '/dashboard/staff/finance/bank-accounts',
              icon: <Building className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/bank-accounts'),
              requiredPermissions: ['finance.view_schoolbankdetailmodel'],
            },
            {
              name: 'Payment Gateways',
              href: '/dashboard/staff/finance/gateways',
              icon: <Shield className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/gateways'),
              requiredPermissions: ['finance.view_paymentgatewayconfigmodel'],
            },
            {
              name: 'Finance Settings',
              href: '/dashboard/staff/finance/settings',
              icon: <Sliders className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/finance/settings'),
              requiredPermissions: ['finance.change_financesettingmodel'],
            },
          ],
        },
      ],
    },
    {
      name: "Salary Management",
      href: "#",
      icon: <Coins className="h-5 w-5" />,
      moduleCode: "salary_management",
      children: [
        {
          name: "Dashboard",
          href: "/dashboard/staff/salary/dashboard",
          icon: <Layout className="h-4 w-4" />,
          requiredPermissions: ["salary_management.add_salaryrecordmodel"]
        },
        {
          name: "Payroll",
          href: "#",
          icon: <FileText className="h-4 w-4" />,
          children: [
            {
              name: "All Payroll",
              href: "/dashboard/staff/salary/payroll",
              icon: <List className="h-4 w-4" />,
              requiredPermissions: ["salary_management.view_salaryrecordmodel"]
            },
            {
              name: "Bulk Payroll",
              href: "/dashboard/staff/salary/bulk-payslips",
              icon: <Layers className="h-4 w-4" />,
              requiredPermissions: ["salary_management.add_salaryrecordmodel"]
            },
            {
              name: "Annual Payslips",
              href: "/dashboard/staff/salary/annual-payslips",
              icon: <Calendar className="h-4 w-4" />,
              requiredPermissions: ["salary_management.view_salaryrecordmodel"]
            }
          ]
        },
        {
          name: "Salary Structure",
          href: "/dashboard/staff/salary/structure",
          icon: <Building className="h-4 w-4" />,
          requiredPermissions: ["salary_management.add_salaryrecordmodel"]
        },
        {
          name: "Salary Configuration",
          href: "/dashboard/staff/salary/settings",
          icon: <Settings className="h-4 w-4" />,
          requiredPermissions: ["salary_management.change_salarysettingmodel"]
        },

        {
          name: "Bonuses",
          href: "#",
          icon: <Award className="h-4 w-4" />,
          children: [
            {
              name: "Special Bonuses",
              href: "/dashboard/staff/salary/bonuses",
              icon: <Star className="h-4 w-4" />,
              requiredPermissions: ["salary_management.add_salaryrecordmodel"]
            },
            {
              name: "Bonus Categories",
              href: "/dashboard/staff/salary/bonus-categories",
              icon: <Tags className="h-4 w-4" />,
              requiredPermissions: ["salary_management.add_salaryrecordmodel"]
            },
            {
              name: "My Special Bonus",
              href: "/dashboard/staff/salary/bonuses/my-bonus",
              icon: <Gift className="h-4 w-4" />,
              requiredPermissions: []
            }
          ]
        },
        {
          name: "Reports & Export",
          href: "#",
          icon: <BarChart2 className="h-4 w-4" />,
          children: [
            {
              name: "Salary Report",
              href: "/dashboard/staff/salary/report",
              icon: <FileSpreadsheet className="h-4 w-4" />,
              requiredPermissions: ["salary_management.add_salaryrecordmodel"]
            },
            {
              name: "Salary Excel Export",
              href: "/dashboard/staff/salary/excel-export",
              icon: <Download className="h-4 w-4" />,
              requiredPermissions: ["salary_management.add_salaryrecordmodel"]
            }
          ]
        },
        {
          name: "Loans & Advances",
          href: "#",
          icon: <CreditCard className="h-4 w-4" />,
          children: [
            {
              name: "Salary Advance",
              href: "/dashboard/staff/salary/advances",
              icon: <ArrowUpCircle className="h-4 w-4" />,
              requiredPermissions: ["salary_management.view_salaryrecordmodel"]
            },
            {
              name: "Staff Loans",
              href: "/dashboard/staff/salary/loans",
              icon: <Users className="h-4 w-4" />,
              requiredPermissions: ["salary_management.view_salaryrecordmodel"]
            },
            {
              name: "Staff Loan Debtors",
              href: "/dashboard/staff/salary/loan-debtors",
              icon: <UserCheck className="h-4 w-4" />,
              requiredPermissions: ["salary_management.view_salaryrecordmodel"]
            }
          ]
        },
        {
          name: "My Payslip",
          href: "/dashboard/staff/salary/my-payslip",
          icon: <CalendarDays className="h-4 w-4" />,
          requiredPermissions: []
        },
        {
          name: "Global Settings",
          href: "/dashboard/staff/salary/global-settings",
          icon: <Sliders className="h-4 w-4" />,
          requiredPermissions: ["salary_management.change_salarysettingmodel"]
        }
      ]
    },
    {
      name: 'Inventory & POS',
      href: '#',
      icon: <Package className="h-5 w-5" />,
      moduleCode: 'inventory',
      children: [
        {
          name: 'Inventory Report',
          href: '/dashboard/staff/inventory/inventory-report',
          icon: <FileText className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/inventory/inventory-report'),
          requiredPermissions: ['inventory.view_inventory_report'],
        },
        {
          name: 'Point of Sale',
          href: '#',
          icon: <ShoppingCart className="h-4 w-4" />,
          children: [
            {
              name: 'Place Order',
              href: '/dashboard/staff/inventory/sales/new',
              icon: <Monitor className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/sales/new'),
              requiredPermissions: ['inventory.add_inventorysalemodel'],
            },
            {
              name: 'Sales History',
              href: '/dashboard/staff/inventory/sales',
              icon: <History className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/sales'),
              requiredPermissions: ['inventory.add_inventorysalemodel'],
            },
            {
              name: 'Online Orders',
              href: '/dashboard/staff/inventory/online-orders',
              icon: <PackageCheck className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/online-orders'),
              moduleCode: 'online_store',
              requiredPermissions: ['inventory.manage_store_orders', 'inventory.add_inventorysalemodel'],
            },
          ],
        },
        {
          name: 'Catalog & Suppliers',
          href: '#',
          icon: <Layers className="h-4 w-4" />,
          children: [
            {
              name: 'Items',
              href: '/dashboard/staff/inventory/items',
              icon: <Package className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/items'),
              requiredPermissions: ['inventory.view_inventoryitemmodel'],
            },
            {
              name: 'Suppliers',
              href: '/dashboard/staff/inventory/suppliers',
              icon: <Building className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/suppliers'),
              requiredPermissions: ['inventory.view_inventoryitemmodel'],
            },
            {
              name: 'Categories',
              href: '/dashboard/staff/inventory/categories',
              icon: <FolderOpen className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/categories'),
              requiredPermissions: ['inventory.view_inventoryitemmodel'],
            },
            {
              name: 'Locations',
              href: '/dashboard/staff/inventory/locations',
              icon: <MapPin className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/locations'),
              requiredPermissions: ['inventory.view_inventoryitemmodel'],
            },
            {
              name: 'Shop Products',
              href: '/dashboard/staff/inventory/shop-products',
              icon: <Store className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/shop-products'),
              requiredPermissions: ['inventory.view_inventoryitemmodel'],
            },
          ],
        },
        {
          name: 'Stock Movements',
          href: '#',
          icon: <ArrowRightLeft className="h-4 w-4" />,
          children: [
            {
              name: 'Stock In',
              href: '/dashboard/staff/inventory/stock-in',
              icon: <ArrowDownCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/stock-in'),
              requiredPermissions: ['inventory.view_inventorystockinmodel'],
            },
            {
              name: 'Stock Out',
              href: '/dashboard/staff/inventory/stock-out',
              icon: <ArrowUpCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/stock-out'),
              requiredPermissions: ['inventory.view_inventorystockinmodel'],
            },
            {
              name: 'Stock Transfers',
              href: '/dashboard/staff/inventory/transfers',
              icon: <RefreshCw className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/transfers'),
              requiredPermissions: ['inventory.view_inventorystockinmodel'],
            },
          ],
        },
        {
          name: 'Procurement',
          href: '#',
          icon: <Truck className="h-4 w-4" />,
          children: [
            {
              name: 'Purchase Orders',
              href: '/dashboard/staff/inventory/purchase-orders',
              icon: <ClipboardList className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/purchase-orders'),
              requiredPermissions: ['inventory.view_inventorypurchaseordermodel'],
            },
            {
              name: 'Purchase Advances',
              href: '/dashboard/staff/inventory/advances',
              icon: <Wallet className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/advances'),
              requiredPermissions: ['inventory.view_inventorypurchaseordermodel'],
            },
          ],
        },
        {
          name: 'Assignments',
          href: '#',
          icon: <Users className="h-4 w-4" />,
          children: [
            {
              name: 'View Allocations',
              href: '/dashboard/staff/inventory/allocations',
              icon: <Package className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/allocations'),
              requiredPermissions: ['inventory.view_inventoryassignmentmodel'],
            },
            {
              name: 'View Collections',
              href: '/dashboard/staff/inventory/collections',
              icon: <PackageCheck className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/collections'),
              requiredPermissions: ['inventory.view_inventoryassignmentmodel'],
            },
            {
              name: 'Assign Items',
              href: '/dashboard/staff/inventory/assignments',
              icon: <ClipboardList className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/assignments'),
              requiredPermissions: ['inventory.view_inventoryassignmentmodel'],
            },
            {
              name: 'Generate Jobs',
              href: '/dashboard/staff/inventory/assignments/jobs',
              icon: <Cog className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/assignments/jobs'),
              requiredPermissions: ['inventory.view_inventoryassignmentmodel'],
            },
          ],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'POS Settings',
              href: '/dashboard/staff/inventory/settings',
              icon: <SlidersHorizontal className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/settings'),
              requiredPermissions: ['inventory.add_inventorysettingmodel'],
            },
            {
              name: 'Shop Access',
              href: '/dashboard/staff/inventory/shop-access',
              icon: <Store className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/shop-access'),
              requiredPermissions: ['inventory.add_inventorysettingmodel'],
            },
            {
              name: 'Banned Debt Users',
              href: '/dashboard/staff/inventory/debt-bans',
              icon: <Ban className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/inventory/debt-bans'),
              requiredPermissions: ['inventory.add_inventorysettingmodel'],
            },
          ],
        },
      ],
    },
    {
      name: 'HR Management',
      href: '#',
      icon: <Users className="h-5 w-5" />,
      children: [
        {
          name: 'All Staff',
          href: '/dashboard/staff/staff',
          icon: <Users className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/staff'),
          requiredPermissions: ['human_resource.view_staffmodel'],
        },
        {
          name: 'Register Staff',
          href: '/dashboard/staff/staff/create',
          icon: <UserCheck className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/staff/create'),
          requiredPermissions: ['human_resource.add_staffmodel'],
        },
        {
          name: 'Departments',
          href: '/dashboard/staff/departments',
          icon: <Building className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/departments'),
          requiredPermissions: ['human_resource.view_departmentmodel'],
        },
        {
          name: 'Positions',
          href: '/dashboard/staff/positions',
          icon: <Award className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/positions'),
          requiredPermissions: ['human_resource.view_positionmodel'],
        },
        {
          name: 'Permission Groups',
          href: '/dashboard/staff/groups',
          icon: <KeyRound className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/groups'),
          requiredPermissions: ['human_resource.view_positionmodel'],
        },
        {
          name: 'HR Settings',
          href: '/dashboard/staff/hr-settings',
          icon: <Settings className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/hr-settings'),
          requiredPermissions: ['human_resource.view_hrsettingmodel'],
        },
      ],
    },
    {
      name: 'Communication',
      href: '#',
      icon: <MessageSquare className="h-5 w-5" />,
      moduleCode: 'communication',
      children: [
        {
          name: 'Bulk Messaging',
          href: '/dashboard/staff/communication/campaigns',
          icon: <Send className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/communication/campaigns'),
          requiredPermissions: ['communication.view_bulkmessagecampaignmodel'],
        },
        {
          name: 'Queries & Helpdesk',
          href: '/dashboard/staff/communication/queries',
          icon: <HelpCircle className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/communication/queries'),
          requiredPermissions: ['communication.view_querymodel'],
        },
        {
          name: 'Announcements',
          href: '/dashboard/staff/communication/announcements',
          icon: <Bell className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/communication/announcements'),
          requiredPermissions: ['communication.view_announcementmodel'],
        },
        {
          name: 'Marquee Messages',
          href: '/dashboard/staff/communication/marquee',
          icon: <Monitor className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/communication/marquee'),
          requiredPermissions: ['communication.view_marqueemessagemodel'],
        },
        {
          name: 'Custom Contacts',
          href: '/dashboard/staff/communication/custom-contacts',
          icon: <Users className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/communication/custom-contacts'),
          requiredPermissions: ['communication.view_customcontactmodel'],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'WhatsApp Configs',
              href: '/dashboard/staff/communication/whatsapp-configs',
              icon: <MessageSquare className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/communication/whatsapp-configs'),
              requiredPermissions: ['communication.manage_communication_settings'],
            },
            {
              name: 'SMTP Configs',
              href: '/dashboard/staff/communication/smtp-configs',
              icon: <MessageSquare className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/communication/smtp-configs'),
              requiredPermissions: ['communication.manage_communication_settings'],
            },
            {
              name: 'SMS Configs',
              href: '/dashboard/staff/communication/sms-configs',
              icon: <Smartphone className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/communication/sms-configs'),
              requiredPermissions: ['communication.manage_communication_settings'],
            },
            {
              name: 'Templates',
              href: '/dashboard/staff/communication/templates',
              icon: <Layout className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/communication/templates'),
              requiredPermissions: ['communication.manage_communication_settings'],
            },
            {
              name: 'General Settings',
              href: '/dashboard/staff/communication/settings',
              icon: <SlidersHorizontal className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/communication/settings'),
              requiredPermissions: ['communication.manage_communication_settings'],
            },
          ],
        },
      ],
    },
    {
      name: 'Attendance',
      href: '#',
      icon: <ClipboardCheck className="h-5 w-5" />,
      moduleCode: 'attendance',
      children: [
        {
          name: 'Live Gate Feed',
          href: '/dashboard/staff/attendance/gate',
          icon: <Radio className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/gate'),
          requiredPermissions: ['attendance.view_attendancedailyrecordmodel'],
        },
        {
          name: 'Daily Records',
          href: '/dashboard/staff/attendance/records',
          icon: <ListChecks className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/records'),
          requiredPermissions: ['attendance.view_attendancedailyrecordmodel'],
        },
        {
          name: 'Manual Roll Call',
          href: '/dashboard/staff/attendance/manual',
          icon: <Edit className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/manual'),
          requiredPermissions: ['attendance.add_attendanceeventmodel'],
        },
        {
          name: 'Subject Attendance',
          href: '/dashboard/staff/attendance/subject',
          icon: <BookOpen className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/subject'),
          requiredPermissions: ['attendance.add_attendanceeventmodel'],
        },
        {
          name: 'Exceptions',
          href: '/dashboard/staff/attendance/exceptions',
          icon: <MapPin className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/exceptions'),
          requiredPermissions: ['attendance.view_attendanceexceptionmodel'],
        },
        {
          name: 'Pickups',
          href: '/dashboard/staff/attendance/pickups',
          icon: <UserCheck className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/pickups'),
          requiredPermissions: ['attendance.view_pickuplogmodel'],
        },
        {
          name: 'Visitors',
          href: '/dashboard/staff/attendance/visitors',
          icon: <Users className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/visitors'),
          requiredPermissions: ['attendance.view_visitorlogmodel'],
        },
        {
          name: 'Event Attendance',
          href: '/dashboard/staff/attendance/events',
          icon: <Calendar className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/staff/attendance/events'),
          requiredPermissions: ['attendance.view_eventattendancerecordmodel'],
        },
        {
          name: 'Reports',
          href: '#',
          icon: <FileText className="h-4 w-4" />,
          children: [
            {
              name: 'Missing Credentials',
              href: '/dashboard/staff/attendance/reports/missing',
              icon: <AlertCircle className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/reports/missing'),
              requiredPermissions: ['attendance.view_attendancedailyrecordmodel'],
            },
            {
              name: 'Term Summaries',
              href: '/dashboard/staff/attendance/reports/summaries',
              icon: <BarChart2 className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/reports/summaries'),
              requiredPermissions: ['attendance.view_attendancesummarymodel'],
            },
          ],
        },
        {
          name: 'Configuration',
          href: '#',
          icon: <Settings className="h-4 w-4" />,
          children: [
            {
              name: 'Devices',
              href: '/dashboard/staff/attendance/devices',
              icon: <ScanLine className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/devices'),
              requiredPermissions: ['attendance.view_attendancedevicemodel'],
            },
            {
              name: 'Terminal Sync',
              href: '/dashboard/staff/attendance/command-queue',
              icon: <Activity className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/command-queue'),
              requiredPermissions: ['attendance.view_devicecommandqueuemodel'],
            },
            {
              name: 'Credentials',
              href: '/dashboard/staff/attendance/credentials',
              icon: <Fingerprint className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/credentials'),
              requiredPermissions: ['attendance.view_devicecredentialmodel'],
            },
            {
              name: 'Known Visitors',
              href: '/dashboard/staff/attendance/known-visitors',
              icon: <IdCard className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/known-visitors'),
              requiredPermissions: ['attendance.view_knownvisitormodel'],
            },
            {
              name: 'Settings',
              href: '/dashboard/staff/attendance/settings',
              icon: <Settings className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/attendance/settings'),
              requiredPermissions: ['attendance.view_attendancesettingmodel'],
            },
          ],
        },
      ],
    },
    {
      name: 'System Configuration',
      href: '#',
      icon: <Settings className="h-5 w-5" />,
      children: [
        {
          name: 'School Info',
          href: '/dashboard/setup/school-info',
          icon: <Info className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/setup/school-info'),
          requiredPermissions: ['school_configuration.view_schoolinfomodel'],
        },
        {
          name: 'School Settings',
          href: '/dashboard/setup/school-settings',
          icon: <Settings className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/setup/school-settings'),
          requiredPermissions: ['school_configuration.view_schoolsettingsmodel'],
        },
        {
          name: 'AI Configs',
          href: '/dashboard/setup/ai-configs',
          icon: <Bot className="h-4 w-4" />,
          current: isCurrentPath('/dashboard/setup/ai-configs'),
          requiredPermissions: ['school_configuration.view_schoolaiconfigmodel'],
        },
        {
          name: 'Academic Calendar',
          href: '#',
          icon: <Calendar className="h-4 w-4" />,
          children: [
            {
              name: 'Sessions',
              href: '/dashboard/staff/academic-calendar/sessions',
              icon: <Calendar className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/academic-calendar/sessions'),
              requiredPermissions: ['school_configuration.view_sessionmodel'],
            },
            {
              name: 'Term / Periods',
              href: '/dashboard/staff/academic-calendar/session-periods',
              icon: <Clock className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/academic-calendar/session-periods'),
              requiredPermissions: ['school_configuration.view_academicsessionperiodmodel'],
            },
            {
              name: 'Period Types',
              href: '/dashboard/staff/academic-calendar/period-types',
              icon: <Tag className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/academic-calendar/period-types'),
              requiredPermissions: ['school_configuration.view_academicperiodtypemodel'],
            },
            {
              name: 'Sections',
              href: '/dashboard/staff/academic-calendar/sections',
              icon: <Layers className="h-4 w-4" />,
              current: isCurrentPath('/dashboard/staff/academic-calendar/sections'),
              requiredPermissions: ['school_configuration.view_schoolsectionmodel'],
            },
          ],
        },
      ],
    },
  ];

  // Accordion Logic: Find which parents contain the current active route
  const getActiveParents = (items: NavItem[]): string[] => {
    for (const item of items) {
      if (item.children) {
        const activeChildren = getActiveParents(item.children);
        if (activeChildren.length > 0 || item.children.some(c => c.href === pathname)) {
          return [item.name, ...activeChildren];
        }
      }
    }
    return [];
  };

  // Sync expanded items on load / path change
  useEffect(() => {
    const active = getActiveParents(navItems);
    setExpandedItems(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleExpanded = (name: string, level: number) => {
    if (expandedItems.includes(name)) {
      // Close this item and all its children by filtering it out
      setExpandedItems(prev => prev.filter(i => i !== name));
    } else {
      if (level === 0) {
        // Strict accordion for top-level: close others, open this one
        setExpandedItems([name]);
      } else {
        // For nested submenus: leave parent open, add this one
        setExpandedItems(prev => [...prev, name]);
      }
    }
  };

  const renderNavItem = (item: NavItem, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.name);

    if (!hasAccess(item)) return null;

    const indent = level === 1 ? 'ml-3' : level === 2 ? 'ml-6' : '';

    return (
      <div key={item.name}>
        {hasChildren ? (
          <button
            onClick={() => toggleExpanded(item.name, level)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all mb-0.5 ${indent} ${
              isExpanded
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            }`}
          >
            <span className="flex-shrink-0 text-current">{item.icon}</span>
            <span className="flex-1 text-left truncate">{item.name}</span>
            {isExpanded
              ? <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 opacity-60" />
              : <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 opacity-40" />
            }
          </button>
        ) : (
          <Link
            href={item.href}
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all mb-0.5 ${indent} ${
              item.current
                ? 'border-l-2 border-indigo-600 bg-indigo-50 text-indigo-700 pl-2.5'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            }`}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            <span className="flex-1 truncate">{item.name}</span>
          </Link>
        )}

        {hasChildren && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {item.children!.map(child => renderNavItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-100
          flex flex-col shadow-xl
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:shadow-none md:z-30
        `}
      >
        <div className="flex-shrink-0 px-4 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center bg-indigo-600 shadow-md shadow-indigo-200">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-black text-slate-800 leading-tight truncate">
                {SOFTWARE_NAME}
              </p>
              <p className="text-[10px] font-medium text-slate-400 leading-tight truncate">
                {SOFTWARE_TAGLINE}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 scrollbar-hide">
          {navItems.map(item => renderNavItem(item))}
        </nav>
      </aside>
    </>
  );
}