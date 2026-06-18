// ===== Database Functions (CRUD Operations) =====
// Depends on supabase-config.js which sets window.supabaseClient

// Convenience getter — always reads from window so it works
// regardless of script load order
function db() { return window.supabaseClient; }

const DB = {

  // =====================
  // NEWS
  // =====================
  news: {
    async getAll() {
      const { data, error } = await db().from('news').select('*').order('date', { ascending: false });
      if (error) { console.error('Error fetching news:', error); return []; }
      return data || [];
    },

    async getById(id) {
      const { data, error } = await db().from('news').select('*').eq('id', id).single();
      if (error) { console.error('Error fetching news:', error); return null; }
      return data;
    },

    async create(article) {
      const { data, error } = await db()
        .from('news')
        .insert([{
          title: article.title,
          content: article.content,
          category: article.category || 'announcement',
          image_url: article.image_url || null,
          date: article.date || new Date().toISOString().split('T')[0]
        }])
        .select();
      if (error) { console.error('Error creating news:', error); return null; }
      return data[0];
    },

    async update(id, article) {
      const { data, error } = await db()
        .from('news')
        .update({
          title: article.title,
          content: article.content,
          category: article.category,
          image_url: article.image_url,
          date: article.date
        })
        .eq('id', id)
        .select();
      if (error) { console.error('Error updating news:', error); return null; }
      return data[0];
    },

    async delete(id) {
      const { error } = await db().from('news').delete().eq('id', id);
      if (error) { console.error('Error deleting news:', error); return false; }
      return true;
    }
  },

  // =====================
  // EVENTS
  // =====================
  events: {
    async getAll() {
      const { data, error } = await db().from('events').select('*').order('event_date', { ascending: false });
      if (error) { console.error('Error fetching events:', error); return []; }
      return data || [];
    },

    async getById(id) {
      const { data, error } = await db().from('events').select('*').eq('id', id).single();
      if (error) { console.error('Error fetching event:', error); return null; }
      return data;
    },

    async create(event) {
      const { data, error } = await db()
        .from('events')
        .insert([{
          title: event.title,
          description: event.description,
          image_url: event.image_url || null,
          event_date: event.event_date || new Date().toISOString().split('T')[0]
        }])
        .select();
      if (error) { console.error('Error creating event:', error); return null; }
      return data[0];
    },

    async update(id, event) {
      const { data, error } = await db()
        .from('events')
        .update({
          title: event.title,
          description: event.description,
          image_url: event.image_url,
          event_date: event.event_date
        })
        .eq('id', id)
        .select();
      if (error) { console.error('Error updating event:', error); return null; }
      return data[0];
    },

    async delete(id) {
      const { error } = await db().from('events').delete().eq('id', id);
      if (error) { console.error('Error deleting event:', error); return false; }
      return true;
    }
  },

  // =====================
  // GALLERY
  // =====================
  gallery: {
    async getAll() {
      const { data, error } = await db().from('gallery').select('*').order('created_at', { ascending: false });
      if (error) { console.error('Error fetching gallery:', error); return []; }
      return data || [];
    },

    async getByCategory(category) {
      const { data, error } = await db().from('gallery').select('*').eq('category', category).order('created_at', { ascending: false });
      if (error) { console.error('Error fetching gallery:', error); return []; }
      return data || [];
    },

    async create(item) {
      const { data, error } = await db()
        .from('gallery')
        .insert([{
          title: item.title || 'Gallery Image',
          image_url: item.image_url,
          category: item.category || 'general'
        }])
        .select();
      if (error) { console.error('Error creating gallery item:', error); return null; }
      return data[0];
    },

    async update(id, item) {
      const { data, error } = await db()
        .from('gallery')
        .update({ title: item.title, image_url: item.image_url, category: item.category })
        .eq('id', id)
        .select();
      if (error) { console.error('Error updating gallery item:', error); return null; }
      return data[0];
    },

    async delete(id) {
      const { error } = await db().from('gallery').delete().eq('id', id);
      if (error) { console.error('Error deleting gallery item:', error); return false; }
      return true;
    },

    async uploadImage(file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      const { error } = await db().storage.from('images').upload(fileName, file);
      if (error) { console.error('Error uploading image:', error); return null; }
      const { data: urlData } = db().storage.from('images').getPublicUrl(fileName);
      return urlData.publicUrl;
    },

    async deleteImage(url) {
      try {
        const parts = url.split('/');
        const cleanName = parts[parts.length - 1].split('?')[0];
        const { error } = await db().storage.from('images').remove([cleanName]);
        if (error) { console.error('Error deleting image:', error); return false; }
        return true;
      } catch (e) {
        console.error('Error deleting image:', e);
        return false;
      }
    }
  },

  // =====================
  // CONTACTS
  // =====================
  contacts: {
    async submit(contact) {
      const { data, error } = await db()
        .from('contacts')
        .insert([{ name: contact.name, email: contact.email, subject: contact.subject, message: contact.message }])
        .select();
      if (error) { console.error('Error submitting contact:', error); return null; }
      return data[0];
    },

    async getAll() {
      const { data, error } = await db().from('contacts').select('*').order('created_at', { ascending: false });
      if (error) { console.error('Error fetching contacts:', error); return []; }
      return data || [];
    },

    async markAsRead(id) {
      const { error } = await db().from('contacts').update({ read: true }).eq('id', id);
      if (error) { console.error('Error marking contact as read:', error); return false; }
      return true;
    },

    async delete(id) {
      const { error } = await db().from('contacts').delete().eq('id', id);
      if (error) { console.error('Error deleting contact:', error); return false; }
      return true;
    },

    async getUnreadCount() {
      const { count, error } = await db().from('contacts').select('*', { count: 'exact', head: true }).eq('read', false);
      if (error) { console.error('Error counting unread:', error); return 0; }
      return count || 0;
    }
  },

  // =====================
  // AUTH
  // =====================
  auth: {
    async signIn(email, password) {
      const { data, error } = await db().auth.signInWithPassword({ email, password });
      if (error) { console.error('Login error:', error); return { error: error.message }; }
      return { user: data.user, session: data.session };
    },

    async signOut() {
      const { error } = await db().auth.signOut();
      if (error) { console.error('Sign out error:', error); return false; }
      return true;
    },

    async getSession() {
      const { data: { session } } = await db().auth.getSession();
      return session;
    },

    onAuthStateChange(callback) {
      return db().auth.onAuthStateChange(callback);
    }
  }
};
