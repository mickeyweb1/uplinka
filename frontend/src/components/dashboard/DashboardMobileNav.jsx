import { NavLink } from "react-router-dom";

import {
  House,
  Compass,
  Megaphone,
  WalletCards,
  User,
  Package,
  Users,
  ClipboardList,
  Briefcase,
  ShoppingBag
} from "lucide-react";

const individualItems = [
  {
    label: "Home",
    path: "/dashboard/individual",
    icon: House,
    end: true,
  },
  {
    label: "Discover",
    path: "/dashboard/individual/discover",
    icon: Compass,
  },
  {
    label: "Promote",
    path: "/dashboard/individual/promotions",
    icon: Megaphone,
  },
  {
    label: "Tasks",
    path: "/dashboard/individual/tasks-earnings",
    icon: WalletCards,
  },
{
  label: "Orders",
  path: "/dashboard/individual/orders",
  icon: ShoppingBag,
},
  {
  label: "Jobs",
  path: "/dashboard/individual/jobs",
  icon: Briefcase,
},
  {
    label: "Profile",
    path: "/dashboard/individual/profile",
    icon: User,
  },
  {
  label: "Marketplace",
  path: "/marketplace",
  icon: ShoppingBag,
},
];

const businessItems = [
  {
    label: "Home",
    path: "/dashboard/business",
    icon: House,
    end: true,
  },
  {
  label: "Orders",
  path: "/dashboard/business/orders",
  icon: ShoppingBag,
},
  {
    label: "Products",
    path: "/dashboard/business/products",
    icon: Package,
  },
  {
    label: "Campaigns",
    path: "/dashboard/business/campaigns",
    icon: Megaphone,
  },
  {
    label: "Paid Tasks",
    path: "/dashboard/business/work",
    icon: ClipboardList,
  },
  {
  label: "Jobs",
  path: "/dashboard/business/jobs",
  icon: Briefcase,
},
  {
    label: "Promoters",
    path: "/dashboard/business/promoters",
    icon: Users,
  },
  {
    label: "Profile",
    path: "/dashboard/business/profile",
    icon: User,
  },
];

function DashboardMobileNav({ accountType = "individual" }) {
  const navigationItems =
    accountType === "business" ? businessItems : individualItems;

  return (
    <nav
  className={`dashboard-mobile-nav ${
    accountType === "business"
      ? "dashboard-mobile-nav--business"
      : "dashboard-mobile-nav--individual"
  }`}
      aria-label="Mobile dashboard navigation"
    >
      {navigationItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.label}
            to={item.path}
            end={item.end}
            className={({ isActive }) =>
              `dashboard-mobile-nav__link${
                isActive ? " dashboard-mobile-nav__link--active" : ""
              }`
            }
          >
            <Icon size={21} strokeWidth={1.9} />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default DashboardMobileNav;
