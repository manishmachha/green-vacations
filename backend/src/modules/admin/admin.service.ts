import { db, queryOne } from '../../database/connection';
import { offerRepository } from '../offers/offer.repository';
import { productRepository } from '../products/product.repository';
import { productService } from '../products/product.service';
import { userRepository } from '../users/user.repository';
import { toUserDto } from '../users/user.mapper';
import { mediaRepository } from '../media/media.repository';
import { bookingRepository } from '../bookings/booking.repository';
import { enquiryRepository } from '../enquiries/enquiry.repository';
import { adminActivityService } from './admin-activity.service';

export const adminService = {
  async dashboard() {
    const [statusCounts, customers, recentCustomers, activeOffers, trending, activity, destinations, media, newEnquiries, pendingBookings, enquiriesByModule] = await Promise.all([
      productRepository.countByStatus(),
      userRepository.countCustomers(),
      userRepository.recentCustomers(5),
      offerRepository.countActive(),
      productService.trending(5),
      adminActivityService.recent(10),
      queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM destinations WHERE is_active = 1'),
      mediaRepository.count(),
      enquiryRepository.countNew(),
      bookingRepository.countPending(),
      enquiryRepository.countNewByModule(),
    ]);
    const countOf = (status: string) => statusCounts.find((row) => row.status === status)?.total ?? 0;
    return {
      totals: {
        products: countOf('published') + countOf('draft'),
        publishedProducts: countOf('published'),
        draftProducts: countOf('draft'),
        customers,
        activeOffers,
        destinations: destinations?.total ?? 0,
        mediaFiles: media,
        newEnquiries,
        pendingBookings,
        newEnquiriesByModule: enquiriesByModule,
      },
      recentCustomers: recentCustomers.map((user) => toUserDto(user)),
      trendingProducts: trending,
      recentActivity: activity,
    };
  },
};
