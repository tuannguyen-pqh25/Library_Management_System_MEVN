<template>
  <div class="page-shell py-4">
    <div class="container-fluid">
      
      <!-- Header -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <h2 class="font-display fw-bold text-dark mb-1">
            <span class="text-primary">Quản Lý</span> Kho Sách
          </h2>
          <p class="text-muted-custom mb-0">Quản lý kho và thông tin chi tiết ấn phẩm</p>
        </div>
        <BaseButton variant="primary" class="fw-bold px-4 shadow-sm rounded-pill d-flex align-items-center justify-content-center" @click="openAddModal">
          <i class="fas fa-plus me-2"></i> Thêm Sách Mới
        </BaseButton>
      </div>

      <!-- Filters -->
      <BaseCard class="mb-4 border-0 shadow-sm rounded-4 p-2">
        <div class="row g-3">
          <div class="col-md-3">
            <div class="position-relative">
              <span class="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" style="pointer-events: none; z-index: 5;">
                <i class="fas fa-filter"></i>
              </span>
              <select class="form-select custom-height shadow-none ps-5 rounded-3 bg-light border-0" v-model="filterStock">
                <option value="all">Tất cả trạng thái</option>
                <option value="in_stock">Còn sách</option>
                <option value="out_of_stock">Hết sách</option>
              </select>
            </div>
          </div>
          <div class="col-md-9">
            <div class="input-group">
              <input
                type="text"
                class="form-control custom-height shadow-none rounded-start-3 bg-light border-0 ps-4"
                placeholder="Tìm kiếm theo tên sách hoặc tác giả..."
                v-model="searchText"
                @keyup.enter="search"
              >
              <button 
                v-if="searchText" 
                class="btn btn-light custom-height text-muted px-2 border-0" 
                type="button" 
                @click="searchText = ''; search()" 
                title="Xóa tìm kiếm"
              >
                <i class="fas fa-times"></i>
              </button>
              <button class="btn btn-primary px-4 custom-height z-0" type="button" @click="search">
                <i class="fas fa-search"></i>
              </button>
              <button
                class="btn custom-height rounded-end-3 z-0"
                type="button"
                @click="toggleVoiceSearch"
                :class="isListening ? 'btn-danger text-white' : 'btn-light border-start text-secondary'"
                title="Tìm kiếm bằng giọng nói"
              >
                <i class="fas fa-microphone" :class="{ 'fa-beat-fade': isListening }"></i>
              </button>
            </div>
          </div>
        </div>
      </BaseCard>

      <!-- Empty State -->
      <BaseCard v-if="filteredBooks.length === 0" class="text-center py-5 border-0 shadow-sm rounded-4">
        <div class="mb-3"><i class="fas fa-box-open fa-4x opacity-25"></i></div>
        <p class="text-muted fw-medium fs-5 mb-0">Kho sách hiện đang trống hoặc không tìm thấy kết quả.</p>
      </BaseCard>

      <!-- Grid -->
      <div v-else>
        <div class="d-flex justify-content-between align-items-center mb-3 px-2 flex-wrap gap-2">
          <small class="text-muted-custom fw-semibold">
            Hiển thị {{ paginatedBooks.length }} trên tổng số {{ filteredBooks.length }} sách
          </small>
          <div class="d-flex align-items-center gap-2">
            <label class="text-muted-custom fw-semibold small text-nowrap">Hiển thị:</label>
            <select
              class="form-select form-select-sm w-auto bg-light border-0 fw-bold text-primary shadow-none cursor-pointer rounded-pill px-3"
              v-model="itemsPerPage"
              @change="currentPage = 1"
            >
              <option :value="10">10 dòng</option>
              <option :value="20">20 dòng</option>
              <option :value="50">50 dòng</option>
              <option :value="100">100 dòng</option>
            </select>
          </div>
        </div>
        <div class="row g-4">
          <div
            v-for="(book, index) in paginatedBooks"
            :key="book._id"
            class="col-xl-3 col-lg-4 col-md-6 col-sm-12"
          >
            <BaseCard class="h-100 border-0 shadow-sm book-card p-0 overflow-hidden d-flex flex-column" style="cursor: pointer;" @click="viewDetails(book)">
              
              <div class="position-absolute top-0 start-0 w-100 p-3 d-flex justify-content-end z-index-1">
                <span
                  class="badge rounded-pill shadow-sm px-3 py-2 fw-medium"
                  :class="book.SoQuyen > 0 ? 'bg-success' : 'bg-danger'"
                >
                  {{ book.SoQuyen > 0 ? `Sẵn sàng: ${book.SoQuyen}` : 'Đã hết' }}
                </span>
              </div>

              <div class="img-container bg-light position-relative">
                 <img
                    :src="book.HinhAnh || 'https://via.placeholder.com/200x300?text=No+Image'"
                    class="book-img"
                    :alt="book.TenSach"
                    @error="(e) => { e.target.src = 'https://via.placeholder.com/200x300?text=No+Image' }"
                  >
              </div>

              <div class="p-3 d-flex flex-column flex-grow-1 text-center bg-white">
                <h6 class="fw-bold text-dark text-truncate-2 mb-1" :title="book.TenSach">
                  {{ book.TenSach }}
                </h6>
                <p class="text-muted small mb-3 fst-italic text-truncate">{{ book.TacGia }}</p>
                
                <div class="mt-auto d-flex justify-content-center gap-2">
                   <button class="btn btn-sm btn-light text-primary rounded-circle action-btn shadow-sm" @click.stop="viewDetails(book)" title="Xem chi tiết">
                      <i class="fas fa-eye"></i>
                   </button>
                   <button class="btn btn-sm btn-light text-warning rounded-circle action-btn shadow-sm" @click.stop="openEditModal(book)" title="Chỉnh sửa">
                      <i class="fas fa-pen"></i>
                   </button>
                   <button class="btn btn-sm btn-light text-danger rounded-circle action-btn shadow-sm" @click.stop="deleteSach(book)" title="Xóa sách">
                      <i class="fas fa-trash"></i>
                   </button>
                </div>
              </div>

            </BaseCard>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div class="d-flex justify-content-center mt-5" v-if="totalPages > 1">
        <div class="btn-group shadow-sm rounded-pill overflow-hidden">
          <button class="btn btn-white border" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
            <i class="fas fa-chevron-left text-secondary"></i>
          </button>
          <span class="btn btn-white border-top border-bottom fw-semibold px-4 text-primary bg-light" style="pointer-events: none;">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button class="btn btn-white border" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">
            <i class="fas fa-chevron-right text-secondary"></i>
          </button>
        </div>
      </div>

      <!-- Add/Edit Modal -->
      <div class="modal fade" id="sachModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-xl modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg overflow-hidden rounded-4">
            
            <div class="modal-header bg-primary text-white py-3 px-4 border-0">
              <h5 class="modal-title fw-bold">
                <i class="fas me-2" :class="isEdit ? 'fa-edit' : 'fa-plus-circle'"></i>
                {{ isEdit ? 'Cập Nhật Thông Tin Sách' : 'Thêm Sách Mới' }}
              </h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body p-0 bg-light">
               <Form :key="formKey" @submit="saveSach" :validation-schema="bookSchema" :initial-values="formData" :validate-on-input="true" v-slot="{ errors }">
                  <div class="row g-0" style="height: 75vh;"> 
                      
                      <!-- Left Column: Image -->
                      <div class="col-lg-4 bg-white border-end d-flex flex-column p-4 h-100 overflow-auto">
                          <h6 class="fw-bold text-secondary mb-3"><i class="fas fa-image me-2"></i>Ảnh Bìa</h6>
                          
                          <div class="upload-area flex-grow-1 d-flex flex-column justify-content-center align-items-center mb-3 bg-light rounded-4 border-2 border-dashed shadow-sm" 
                               @click="openImageUploader" 
                               style="min-height: 250px;">
                               
                               <div v-if="uploadingImage" class="text-center">
                                  <div class="spinner-border text-primary mb-2 spinner-border-sm"></div>
                                  <p class="small text-muted fw-medium mb-0">Đang tối ưu & tải lên...</p>
                               </div>
                               
                               <div v-else-if="imageUrl" class="position-relative w-100 h-100 preview-container d-flex align-items-center justify-content-center p-2">
                                  <img :src="imageUrl" class="img-fluid rounded" style="max-height: 100%; object-fit: contain;">
                                  <div class="overlay d-flex align-items-center justify-content-center rounded">
                                      <span class="btn btn-light btn-sm fw-bold shadow-sm rounded-pill px-3"><i class="fas fa-camera me-1"></i> Đổi ảnh</span>
                                  </div>
                               </div>

                               <div v-else class="text-center p-4">
                                  <div class="icon-circle bg-primary-subtle text-primary mb-3 mx-auto d-flex align-items-center justify-content-center rounded-circle" style="width: 64px; height: 64px;">
                                      <i class="fas fa-cloud-upload-alt fa-2x"></i>
                                  </div>
                                  <h6 class="fw-bold text-dark mb-1">Click để chọn ảnh bìa</h6>
                                  <p class="text-muted small mb-0">Hỗ trợ JPG, PNG (Tối đa 5MB)</p>
                               </div>
                          </div>

                          <div class="form-group mt-2">
                               <Field name="HinhAnh" type="text" class="form-control bg-light border-0" placeholder="Hoặc dán URL ảnh trực tiếp vào đây..." v-model="imageUrl" />
                               <ErrorMessage name="HinhAnh" class="text-danger small mt-1 d-block" />
                          </div>
                           <input type="file" ref="fileInput" class="d-none" accept="image/*" @change="handleFileSelect" />
                      </div>

                      <!-- Right Column: Form -->
                      <div class="col-lg-8 bg-white d-flex flex-column h-100">
                          
                          <div class="p-4 overflow-auto flex-grow-1">
                              
                              <!-- General Info -->
                              <div class="mb-4">
                                  <h6 class="text-uppercase text-primary small fw-bold mb-3 d-flex align-items-center"><i class="fas fa-info-circle me-2"></i>Thông tin chung</h6>
                                  <div class="row g-3">
                                      <div class="col-12">
                                          <label class="form-label fw-semibold small text-muted">Tên Sách <span class="text-danger">*</span></label>
                                          <Field name="TenSach" type="text" class="form-control bg-light border-0" :class="{'is-invalid': errors.TenSach}" placeholder="Nhập tên sách đầy đủ..." v-model="formData.TenSach" />
                                          <ErrorMessage name="TenSach" class="invalid-feedback small" />
                                      </div>
                                      <div class="col-md-6">
                                          <label class="form-label fw-semibold small text-muted">Tác Giả <span class="text-danger">*</span></label>
                                          <Field name="TacGia" type="text" class="form-control bg-light border-0" :class="{'is-invalid': errors.TacGia}" placeholder="Tên tác giả" v-model="formData.TacGia" />
                                          <ErrorMessage name="TacGia" class="invalid-feedback small" />
                                      </div>
                                       <div class="col-md-6">
                                          <label class="form-label fw-semibold small text-muted">Nhà Xuất Bản</label>
                                          <Field name="MaNXB" as="select" class="form-select bg-light border-0" :class="{'is-invalid': errors.MaNXB}" v-model="formData.MaNXB">
                                              <option value="" disabled>Chọn nhà xuất bản...</option>
                                              <option v-for="nxb in publishers" :key="nxb.MaNXB" :value="nxb.MaNXB">{{ nxb.TenNXB }}</option>
                                          </Field>
                                          <ErrorMessage name="MaNXB" class="invalid-feedback small" />
                                      </div>
                                  </div>
                              </div>

                              <!-- Publication Details -->
                              <div class="mb-4">
                                  <h6 class="text-uppercase text-primary small fw-bold mb-3 d-flex align-items-center"><i class="fas fa-tags me-2"></i>Chi tiết phân loại</h6>
                                  <div class="row g-3">
                                      <div class="col-md-4">
                                           <label class="form-label fw-semibold small text-muted">Thể Loại</label>
                                           <Field name="TheLoai" as="select" class="form-select bg-light border-0" :class="{'is-invalid': errors.TheLoai}" v-model="formData.TheLoai">
                                               <option value="" disabled>Chọn thể loại...</option>
                                               <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
                                           </Field>
                                           <ErrorMessage name="TheLoai" class="invalid-feedback small" />
                                      </div>
                                      <div class="col-md-4">
                                           <label class="form-label fw-semibold small text-muted">Ngôn Ngữ</label>
                                           <Field name="NgonNgu" type="text" class="form-control bg-light border-0" :class="{'is-invalid': errors.NgonNgu}" v-model="formData.NgonNgu" placeholder="Tiếng Việt, English..." />
                                           <ErrorMessage name="NgonNgu" class="invalid-feedback small" />
                                      </div>
                                      <div class="col-md-2">
                                           <label class="form-label fw-semibold small text-muted">Năm XB</label>
                                           <Field name="NamXuatBan" type="number" class="form-control bg-light border-0" :class="{'is-invalid': errors.NamXuatBan}" v-model="formData.NamXuatBan" />
                                           <ErrorMessage name="NamXuatBan" class="invalid-feedback small" />
                                      </div>
                                      <div class="col-md-2">
                                           <label class="form-label fw-semibold small text-muted">Trang</label>
                                           <Field name="SoTrang" type="number" class="form-control bg-light border-0" :class="{'is-invalid': errors.SoTrang}" v-model="formData.SoTrang" />
                                           <ErrorMessage name="SoTrang" class="invalid-feedback small" />
                                      </div>
                                  </div>
                              </div>

                              <!-- Pricing & Inventory -->
                              <div class="p-3 bg-light rounded-4 border-0 mb-4">
                                  <div class="row g-3">
                                      <div class="col-md-6">
                                          <label class="form-label fw-bold text-primary small mb-2">Đơn Giá Nhập</label>
                                          <div class="input-group">
                                              <Field name="DonGia" type="number" class="form-control bg-white border-0 fw-bold text-primary" :class="{'is-invalid': errors.DonGia}" placeholder="0" v-model="formData.DonGia" />
                                              <span class="input-group-text bg-white border-0 fw-bold text-primary">VNĐ</span>
                                          </div>
                                          <ErrorMessage name="DonGia" class="invalid-feedback small d-block" />
                                      </div>
                                      <div class="col-md-6">
                                           <label class="form-label fw-bold text-success small mb-2">Số Lượng Nhập</label>
                                           <div class="input-group">
                                              <Field name="SoQuyen" type="number" class="form-control bg-white border-0 fw-bold text-success" :class="{'is-invalid': errors.SoQuyen}" v-model="formData.SoQuyen" />
                                              <span class="input-group-text bg-white border-0 text-success">Quyển</span>
                                           </div>
                                           <ErrorMessage name="SoQuyen" class="invalid-feedback small d-block" />
                                      </div>
                                  </div>
                              </div>

                              <!-- Description -->
                               <div>
                                   <label class="form-label fw-semibold small text-muted"><i class="fas fa-align-left me-2"></i>Mô Tả Nội Dung</label>
                                   <Field name="MoTa" as="textarea" class="form-control bg-light border-0" :class="{'is-invalid': errors.MoTa}" rows="5" v-model="formData.MoTa" placeholder="Tóm tắt nội dung sách..." />
                                   <ErrorMessage name="MoTa" class="invalid-feedback small" />
                              </div>
                          </div>

                          <div class="modal-footer bg-white border-top py-3 px-4 justify-content-end mt-auto">
                              <BaseButton variant="light" class="px-4 fw-medium" data-bs-dismiss="modal">Hủy</BaseButton>
                              <BaseButton type="submit" variant="primary" class="px-5 fw-bold shadow-sm rounded-pill ms-2">
                                  <i class="fas fa-save me-2"></i> {{ isEdit ? 'Lưu Thay Đổi' : 'Thêm Sách' }}
                              </BaseButton>
                          </div>

                      </div>
                  </div>
               </Form>
            </div>
          </div>
        </div>
      </div>

      <!-- Detail Modal -->
      <div class="modal fade" id="sachDetailModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
            <div class="modal-header border-bottom-0 pb-0 bg-white">
               <button type="button" class="btn-close" aria-label="Đóng" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body pt-0 pb-4 px-4 bg-white" v-if="selectedBook">
               <div class="row g-4">
                  <div class="col-md-4">
                      <div class="rounded-4 overflow-hidden shadow-sm mb-3 bg-light d-flex align-items-center justify-content-center p-2" style="height: 350px;">
                          <img
                          :src="selectedBook.HinhAnh || 'https://via.placeholder.com/200x300?text=No+Image'"
                          class="img-fluid rounded-3"
                          style="max-height: 100%; object-fit: contain;"
                          @error="(e) => { e.target.src = 'https://via.placeholder.com/200x300?text=No+Image' }"
                          >
                      </div>
                      <div class="d-grid">
                          <span class="badge py-2 rounded-pill shadow-sm fs-6 fw-medium" :class="selectedBook.SoQuyen > 0 ? 'bg-success' : 'bg-danger'">
                              <i class="fas me-2" :class="selectedBook.SoQuyen > 0 ? 'fa-check-circle' : 'fa-times-circle'"></i>
                              {{ selectedBook.SoQuyen > 0 ? `Còn ${selectedBook.SoQuyen} quyển` : 'Hết sách' }}
                          </span>
                      </div>
                  </div>

                  <div class="col-md-8">
                      <h3 class="fw-bold mb-2 text-dark font-display">{{ selectedBook.TenSach }}</h3>
                      <p class="text-primary fw-medium mb-4 fs-5"><i class="fas fa-pen-nib me-2"></i>{{ selectedBook.TacGia }}</p>
                      
                      <div class="bg-light p-4 rounded-4 mb-4 border-0">
                          <div class="row g-4">
                              <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Mã Sách</small>
                                  <span class="fw-semibold text-dark">{{ selectedBook.MaSach }}</span>
                              </div>
                              <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Nhà Xuất Bản</small>
                                  <div class="fw-semibold text-dark">{{ getPublisherName(selectedBook.MaNXB) }}</div>
                                  <small v-if="selectedBook.MaNXB" class="text-muted font-monospace" style="font-size: 0.72rem;">Mã: {{ selectedBook.MaNXB }}</small>
                              </div>
                              <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Năm xuất bản</small>
                                  <span class="fw-semibold text-dark">{{ selectedBook.NamXuatBan }}</span>
                              </div>
                              <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Thể loại</small>
                                  <span class="badge bg-info text-dark rounded-pill px-3">{{ selectedBook.TheLoai }}</span>
                              </div>
                              <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Ngôn ngữ</small>
                                  <span class="fw-semibold text-dark">{{ selectedBook.NgonNgu }}</span>
                              </div>
                               <div class="col-sm-6">
                                  <small class="text-muted text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Số trang</small>
                                  <span class="fw-semibold text-dark">{{ selectedBook.SoTrang }} trang</span>
                              </div>
                              <div class="col-sm-6">
                                  <small class="text-primary text-uppercase fw-bold mb-1 d-block" style="font-size: 0.7rem;">Đơn giá</small>
                                  <span class="fw-bold text-primary fs-5">{{ formatCurrency(selectedBook.DonGia) }}</span>
                              </div>
                          </div>
                      </div>
                      
                      <div>
                          <h6 class="fw-bold small text-uppercase text-secondary mb-3 d-flex align-items-center"><i class="fas fa-align-left me-2"></i>Giới thiệu nội dung</h6>
                          <div class="p-0">
                               <p class="text-secondary mb-0 lh-lg" style="text-align: justify; font-size: 0.95rem;">
                                  {{ selectedBook.MoTa || 'Chưa có mô tả nội dung cho sách này.' }}
                               </p>
                          </div>
                      </div>

                      <!-- ACTION BUTTONS -->
                      <div class="d-flex gap-2 mt-4 pt-4 border-top">
                          <button class="btn btn-outline-primary fw-bold px-4 rounded-pill" @click="closeDetailModal(); openEditModal(selectedBook);">
                              <i class="fas fa-edit me-2"></i>Chỉnh sửa
                          </button>
                          <button class="btn btn-outline-danger fw-bold px-4 rounded-pill" @click="closeDetailModal(); deleteSach(selectedBook);">
                              <i class="fas fa-trash me-2"></i>Xóa
                          </button>
                      </div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Delete Confirmation Modal -->
  <div class="modal fade" id="deleteConfirmModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
    <div class="modal-dialog modal-dialog-centered" style="max-width: 520px;">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header border-0 pb-0 px-4 pt-4 d-flex align-items-center justify-content-between">
          <h5 class="modal-title fw-bold text-dark mb-0 fs-5">
            Xác nhận xóa ấn phẩm
          </h5>
          <button type="button" class="btn-close shadow-none" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body px-4 py-3">
          <p class="text-dark mb-3">
            Bạn có chắc muốn xóa cuốn sách "<strong>{{ bookToDelete?.TenSach }}</strong>" khỏi hệ thống không?
          </p>

          <!-- Cảnh báo khi còn tồn kho -->
          <div v-if="bookToDelete?.SoQuyen > 0" class="custom-warning-card p-3 rounded-4 mb-2">
            <div class="small fw-medium lh-base">
              Sách hiện đang còn <strong>{{ bookToDelete?.SoQuyen }}</strong> quyển trong kho. Việc xóa sách còn tồn kho có thể ảnh hưởng đến tính toàn vẹn dữ liệu nếu đang có độc giả mượn.
            </div>
          </div>
        </div>
        <div class="modal-footer border-0 px-4 pb-4 pt-1 d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-cancel-custom rounded-3 px-4 py-2 fw-medium" data-bs-dismiss="modal" :disabled="isDeleting">
            Hủy
          </button>
          <button
            type="button"
            class="btn btn-confirm-danger rounded-3 px-4 py-2 fw-medium"
            @click="confirmDeleteSach"
            :disabled="isDeleting"
          >
            <span v-if="isDeleting" class="spinner-border spinner-border-sm me-1"></span>
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Toast Notification -->
  <div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 1055;">
    <div id="successToast" class="toast align-items-center text-white bg-success border-0" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="d-flex">
        <div class="toast-body fw-medium d-flex align-items-center">
          <i class="fas fa-check-circle me-2 fs-5"></i>
          {{ notificationMessage }}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Modal, Toast } from "bootstrap"
import { Form, Field, ErrorMessage } from "vee-validate"
import * as yup from "yup"
import SachService from "@/services/sach.service"
import NhaXuatBanService from "@/services/nhaxuatban.service"
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const bookSchema = yup.object().shape({
  TenSach: yup.string().required("Tên sách là bắt buộc!").min(2, "Quá ngắn").max(200, "Quá dài"),
  MaNXB: yup.string().required("Bắt buộc").max(50, "Quá dài"),
  TacGia: yup.string().required("Bắt buộc").max(100, "Quá dài"),
  NamXuatBan: yup.number().required("Bắt buộc").typeError("Phải là số").min(1900, "Từ 1900+").max(new Date().getFullYear() + 1, "Không hợp lệ"),
  SoQuyen: yup.number().required("Bắt buộc").typeError("Phải là số").min(0, "Không được âm").max(10000, "Quá nhiều"),
  DonGia: yup.number().required("Bắt buộc").typeError("Phải là số").min(0, "Không được âm"),
  SoTrang: yup.number().nullable().transform((v, o) => (o === '' || o === undefined) ? null : v),
  NgonNgu: yup.string().nullable(),
  TheLoai: yup.string().nullable(),
  MoTa: yup.string().nullable(),
})

const loading = ref(false)
const imageUrl = ref("")
const uploadingImage = ref(false)
let uploadAbortController = null

const books = ref([])
const searchText = ref("")
const filterStock = ref("all")
const currentPage = ref(1)
const itemsPerPage = ref(10)
const selectedBook = ref(null)
const isEdit = ref(false)
const notificationMessage = ref("")

const publishers = ref([])
const categories = ["Khoa học", "Văn học", "Văn học Việt Nam", "Công nghệ thông tin", "Lịch sử", "Thiếu nhi", "Kinh tế", "Tâm lý", "Kỹ năng sống", "Tiểu thuyết", "Tôn giáo", "Triết học", "Giáo khoa", "Truyện tranh"]

const formData = ref({
  TenSach: "",
  TacGia: "",
  MaNXB: "",
  NamXuatBan: "",
  DonGia: "",
  SoQuyen: 0,
  SoTrang: "",
  NgonNgu: "",
  TheLoai: "",
  HinhAnh: "",
  MoTa: "",
})

let detailModalInstance = null
let sachModalInstance = null
let deleteModalInstance = null
let toastInstance = null
const bookToDelete = ref(null)
const isDeleting = ref(false)

const isListening = ref(false)
let recognition = null
const fileInput = ref(null)
const formKey = ref(0)

const filteredBooks = computed(() => {
  let filtered = books.value
  if (filterStock.value === "in_stock") filtered = filtered.filter(b => b.SoQuyen > 0)
  else if (filterStock.value === "out_of_stock") filtered = filtered.filter(b => b.SoQuyen === 0)

  if (searchText.value.trim()) {
    const words = searchText.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    filtered = filtered.filter(b => {
      const title = (b.TenSach || '').toLowerCase()
      const author = (b.TacGia || '').toLowerCase()
      const code = (b.MaSach || '').toLowerCase()
      return words.every(w => title.includes(w) || author.includes(w) || code.includes(w))
    })
  }
  return filtered
})

watch(searchText, () => {
  currentPage.value = 1
})

const totalPages = computed(() => Math.ceil(filteredBooks.value.length / itemsPerPage.value) || 1)

const paginatedBooks = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filteredBooks.value.slice(start, start + itemsPerPage.value)
})

watch(filterStock, () => {
  currentPage.value = 1
})

const formatCurrency = (value) => {
  if (!value) return "0 VNĐ"
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)
}

const retrieveBooks = async () => {
  loading.value = true
  try {
    const response = await SachService.getAll()
    books.value = response.data || []
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const getPublisherName = (maNXB) => {
  if (!maNXB) return 'Chưa xác định'
  const pub = publishers.value.find(p => p.MaNXB === maNXB || p._id === maNXB)
  return pub ? pub.TenNXB : (selectedBook.value?.TenNXB || maNXB)
}

const viewDetails = (book) => {
  selectedBook.value = book
  detailModalInstance?.show()
}

const closeDetailModal = () => {
  try {
    if (detailModalInstance) {
      detailModalInstance.hide()
    } else {
      const modalEl = document.getElementById('sachDetailModal')
      const instance = modalEl && Modal.getInstance(modalEl)
      if (instance) instance.hide()
    }
  } catch (e) {
    // Fallback: dọn dẹp modal thủ công
    const modalEl = document.getElementById('sachDetailModal')
    if (modalEl) {
      modalEl.classList.remove('show')
      modalEl.style.display = 'none'
      modalEl.setAttribute('aria-hidden', 'true')
    }
    document.body.classList.remove('modal-open')
    document.body.style.removeProperty('overflow')
    document.body.style.removeProperty('padding-right')
    document.querySelectorAll('.modal-backdrop').forEach(el => el.remove())
  }
}

const openAddModal = () => {
  isEdit.value = false
  resetForm()
  formKey.value++
  sachModalInstance?.show()
}

const openEditModal = (book) => {
  isEdit.value = true
  formData.value = { ...book }
  imageUrl.value = book.HinhAnh || ""
  formKey.value++
  sachModalInstance?.show()
}

const resetForm = () => {
  formData.value = {
    TenSach: "",
    TacGia: "",
    MaNXB: "",
    NamXuatBan: "",
    DonGia: "",
    SoQuyen: 0,
    SoTrang: "",
    NgonNgu: "",
    TheLoai: "",
    HinhAnh: "",
    MoTa: "",
  }
  imageUrl.value = ""
  uploadingImage.value = false
  if (uploadAbortController) {
    uploadAbortController.abort()
    uploadAbortController = null
  }
}

const saveSach = async () => {
  try {
    formData.value.HinhAnh = imageUrl.value
    if (isEdit.value) {
      await SachService.update(formData.value._id, formData.value)
      notificationMessage.value = "Cập nhật sách thành công!"
    } else {
      await SachService.create(formData.value)
      notificationMessage.value = "Thêm sách thành công!"
    }
    await retrieveBooks()
    sachModalInstance?.hide()
    toastInstance?.show()
  } catch (error) {
    console.error("Lỗi lưu sách:", error)
    alert("Lỗi khi lưu sách")
  }
}

const deleteSach = (book) => {
  bookToDelete.value = book
  deleteModalInstance?.show()
}

const confirmDeleteSach = async () => {
  if (!bookToDelete.value) return
  isDeleting.value = true
  try {
    await SachService.delete(bookToDelete.value._id)
    deleteModalInstance?.hide()
    notificationMessage.value = "Xóa sách thành công!"
    await retrieveBooks()
    toastInstance?.show()
  } catch (error) {
    console.error("Lỗi xóa sách:", error)
    notificationMessage.value = error.response?.data?.message || "Lỗi khi xóa sách"
    toastInstance?.show()
  } finally {
    isDeleting.value = false
    bookToDelete.value = null
  }
}

const changePage = (page) => {
  if (page < 1) page = 1
  if (page > totalPages.value) page = totalPages.value
  currentPage.value = page
}

const search = () => {
  currentPage.value = 1
}

const openImageUploader = () => {
  fileInput.value?.click()
}

const handleFileSelect = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    alert('Chỉ chấp nhận file ảnh (JPG, PNG, WEBP...)!')
    if (event.target) event.target.value = ''
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    alert('Kích thước file không được vượt quá 10MB!')
    if (event.target) event.target.value = ''
    return
  }

  uploadingImage.value = true
  if (uploadAbortController) uploadAbortController.abort()
  uploadAbortController = new AbortController()

  try {
    const compressedFile = await compressImage(file)
    const reader = new FileReader()
    reader.onload = async (e) => {
      const dataUrl = e.target.result
      try {
        const response = await SachService.uploadImage(dataUrl, uploadAbortController.signal)
        const returnedUrl = response.data?.data?.url || response.data?.url
        if (returnedUrl) {
          imageUrl.value = returnedUrl
          formData.value.HinhAnh = returnedUrl
        } else {
          throw new Error('Máy chủ không trả về URL ảnh hợp lệ')
        }
      } catch (uploadError) {
        if (uploadError.name !== 'AbortError' && uploadError.code !== 'ERR_CANCELED') {
          console.error('Upload failed:', uploadError)
          const errorMsg = uploadError.response?.data?.message || (uploadError.response?.status === 502 ? 'Không thể kết nối đến máy chủ Backend (Port 3000 bị tắt hoặc gián đoạn).' : uploadError.message || 'Lỗi mạng')
          alert(`Tải ảnh lên thất bại: ${errorMsg}`)
        }
      } finally {
        uploadingImage.value = false
        uploadAbortController = null
        if (event.target) event.target.value = ''
      }
    }
    reader.onerror = () => {
      alert('Không thể đọc dữ liệu file ảnh!')
      uploadingImage.value = false
      uploadAbortController = null
      if (event.target) event.target.value = ''
    }
    reader.readAsDataURL(compressedFile)
  } catch (error) {
    console.error('File processing failed:', error)
    alert(`Lỗi xử lý ảnh: ${error.message || error}`)
    uploadingImage.value = false
    uploadAbortController = null
    if (event.target) event.target.value = ''
  }
}

const compressImage = (file) => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.onload = () => {
      try {
        const maxDimension = 1200
        let { width, height } = img
        if (width > height) {
          if (width > maxDimension) {
            height = (height * maxDimension) / width
            width = maxDimension
          }
        } else {
          if (height > maxDimension) {
            width = (width * maxDimension) / height
            height = maxDimension
          }
        }
        canvas.width = width
        canvas.height = height
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob((blob) => {
          resolve(blob || file)
        }, 'image/jpeg', 0.9)
      } catch (_) {
        resolve(file)
      }
    }
    img.onerror = () => {
      resolve(file)
    }
    img.src = URL.createObjectURL(file)
  })
}

const toggleVoiceSearch = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    alert('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói.\nVui lòng sử dụng Google Chrome hoặc Microsoft Edge trên máy tính.')
    return
  }

  // Nếu đang lắng nghe, bấm lại để dừng
  if (isListening.value) {
    if (recognition) {
      try { recognition.stop() } catch (e) { /* ignore */ }
    }
    isListening.value = false
    return
  }

  try {
    // Luôn dừng/hủy instance cũ trước khi tạo instance mới để tránh lỗi InvalidStateError
    if (recognition) {
      try { recognition.abort() } catch (e) { /* ignore */ }
    }

    recognition = new SpeechRecognition()
    recognition.lang = 'vi-VN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      isListening.value = true
    }

    recognition.onresult = (event) => {
      if (event.results && event.results[0] && event.results[0][0]) {
        const transcript = event.results[0][0].transcript
        searchText.value = transcript
        search()
      }
    }

    recognition.onend = () => {
      isListening.value = false
    }

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error)
      isListening.value = false
      if (event.error === 'not-allowed') {
        alert('Trình duyệt chưa được cấp quyền sử dụng Micro!\n\nCách xử lý:\n1. Nhấp vào biểu tượng ổ khóa hoặc micro ở bên trái thanh địa chỉ URL (bên trái "localhost:8080").\n2. Bật quyền Microphone sang "Cho phép" (Allow).\n3. Tải lại trang (F5) và thử lại.')
      } else if (event.error === 'network') {
        alert('Lỗi kết nối mạng đến dịch vụ nhận diện giọng nói Google Speech API.\nTrình duyệt cần kết nối Internet để chuyển đổi âm thanh tiếng Việt thành văn bản. Vui lòng kiểm tra lại kết nối mạng.')
      } else if (event.error === 'no-speech') {
        console.log('Không phát hiện âm thanh nói.')
      } else if (event.error !== 'aborted') {
        alert(`Không thể nhận diện giọng nói (Mã lỗi: ${event.error}). Vui lòng thử lại.`)
      }
    }

    recognition.start()
  } catch (err) {
    console.error('Lỗi khởi động nhận diện giọng nói:', err)
    isListening.value = false
    alert('Không thể kích hoạt Micro: ' + (err.message || 'Lỗi không xác định'))
  }
}

onMounted(async () => {
  retrieveBooks()
  try {
    const res = await NhaXuatBanService.getAll()
    publishers.value = res.data || []
  } catch (e) {
    console.error(e)
  }
  detailModalInstance = new Modal(document.getElementById("sachDetailModal"))
  sachModalInstance = new Modal(document.getElementById("sachModal"))
  deleteModalInstance = new Modal(document.getElementById("deleteConfirmModal"))
  toastInstance = new Toast(document.getElementById("successToast"))
})
</script>

<style scoped>
.custom-height { height: 48px; }

/* Upload Area */
.upload-area {
    border-style: dashed !important;
    transition: all 0.2s ease;
    cursor: pointer;
}
.upload-area:hover {
    border-color: var(--bs-primary) !important;
    background-color: var(--bs-primary-bg-subtle) !important;
}
.preview-container .overlay {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0, 0, 0, 0.4);
    opacity: 0;
    transition: opacity 0.2s;
}
.preview-container:hover .overlay {
    opacity: 1;
}

/* Form Styles */
.form-control:focus, .form-select:focus {
    box-shadow: 0 0 0 4px rgba(var(--bs-primary-rgb), 0.1);
}

/* Book Card */
.book-card {
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}
.book-card:hover {
    transform: translateY(-8px);
    box-shadow: 0 15px 30px rgba(0, 0, 0, 0.08) !important;
}
.img-container {
    height: 260px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
}
.book-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
}
.book-card:hover .book-img {
    transform: scale(1.05);
}
.z-index-1 { z-index: 10; }
.action-btn {
    width: 36px;
    height: 36px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
}
.action-btn:hover {
    transform: scale(1.15);
}

.text-truncate-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

/* Text justification fix for description */
.text-justify {
    text-align: justify;
}

/* Custom Modal Warning & Buttons */
.custom-warning-card {
  background-color: #fef9c3;
  border: 1px solid #fef08a;
  color: #713f12;
  font-size: 0.9rem;
  line-height: 1.5;
}

.btn-cancel-custom {
  background-color: #64748b;
  color: #ffffff;
  border: none;
  font-size: 0.9rem;
  transition: all 0.2s ease;
}
.btn-cancel-custom:hover {
  background-color: #475569;
  color: #ffffff;
}

.btn-confirm-danger {
  background-color: #ef4444;
  color: #ffffff;
  border: none;
  font-size: 0.9rem;
  transition: background-color 0.2s;
}
.btn-confirm-danger:hover {
  background-color: #dc2626;
  color: #ffffff;
}
</style>